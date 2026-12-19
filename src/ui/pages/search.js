import {
  binarySearchIterative,
  binarySearchRecursive,
  lowerBoundIterative,
  lowerBoundRecursive,
  upperBoundIterative,
  upperBoundRecursive,
  traceSearch,
} from '../../core/binarySearch.js';
import { createCountingCompare } from '../../core/compare.js';
import { normalizePair } from '../../data/collections.js';
import { h, mount, fmtInt, segmented, ALGO_META } from '../dom.js';
import { formatDuration } from '../format.js';
import { parseQueryNumber } from '../parseSizes.js';

const MODES = [
  { value: 'byId', label: 'Akun (ID)' },
  { value: 'byDegree', label: 'Jumlah teman' },
  { value: 'edges', label: 'Relasi pertemanan' },
];

const ALGO_OPTIONS = [
  { value: 'iterative', label: 'Iteratif', dot: 'iter' },
  { value: 'recursive', label: 'Rekursif', dot: 'rec' },
  { value: 'both', label: 'Keduanya' },
];

const SEARCH = { iterative: binarySearchIterative, recursive: binarySearchRecursive };
const LOWER = { iterative: lowerBoundIterative, recursive: lowerBoundRecursive };
const UPPER = { iterative: upperBoundIterative, recursive: upperBoundRecursive };
const MAX_LISTED = 60;

// State halaman disimpan di modul agar pilihan tidak hilang saat pindah tab.
const state = { mode: 'byId', algo: 'both', inputs: { byId: '', byDegree: '', a: '', b: '' } };
let sink = 0;

/** Rata-rata waktu satu pemanggilan (ns): diulang sampai total ≥ 15 ms agar timer browser cukup presisi. */
function measureNs(fn) {
  let reps = 64;
  for (;;) {
    const start = performance.now();
    for (let i = 0; i < reps; i++) sink += fn();
    const elapsed = performance.now() - start;
    if (elapsed >= 15 || reps >= 1 << 22) return (elapsed * 1e6) / reps;
    reps *= 2;
  }
}

export function render(container, { collections }) {
  const examples = buildExamples(collections);
  const results = h('div', { class: 'result-grid', 'aria-live': 'polite' });
  const formSlot = h('div', { class: 'search-form' });
  const errorSlot = h('div');

  const run = (event) => {
    event?.preventDefault();
    mount(errorSlot);
    const outcome = executeSearch(collections);
    if (outcome.error) {
      mount(errorSlot, h('div', { class: 'alert danger', role: 'alert' }, outcome.error));
      mount(results);
      return;
    }
    mount(results, outcome.cards);
  };

  const renderForm = () => {
    const field = (key, label, placeholder, hint) =>
      h(
        'label',
        { class: 'field' },
        h('span', { class: 'field-label' }, label),
        h('input', {
          class: 'input',
          inputmode: 'numeric',
          placeholder,
          value: state.inputs[key],
          oninput: (e) => (state.inputs[key] = e.target.value),
        }),
        hint ? h('span', { class: 'field-hint' }, hint) : null,
      );

    const inputs = {
      byId: [field('byId', 'ID akun', 'contoh: 107', `ID 0 – ${fmtInt(collections.byId.items.at(-1))}`)],
      byDegree: [field('byDegree', 'Jumlah teman', 'contoh: 25', 'Menampilkan semua akun dengan jumlah teman tersebut')],
      edges: [field('a', 'ID akun A', 'contoh: 0'), field('b', 'ID akun B', 'contoh: 1')],
    }[state.mode];

    mount(
      formSlot,
      h(
        'div',
        { class: 'field' },
        h('span', { class: 'field-label' }, 'Jenis data'),
        segmented({
          options: MODES,
          value: state.mode,
          label: 'Jenis data',
          onChange: (v) => {
            state.mode = v;
            renderForm();
            mount(results);
            mount(errorSlot);
          },
        }),
      ),
      inputs,
      h(
        'div',
        { class: 'field' },
        h('span', { class: 'field-label' }, 'Algoritma'),
        segmented({ options: ALGO_OPTIONS, value: state.algo, label: 'Algoritma', onChange: (v) => (state.algo = v) }),
      ),
    );
  };

  renderForm();

  const exampleButtons = examples.map((ex) =>
    h(
      'button',
      {
        class: 'chip',
        type: 'button',
        onclick: () => {
          state.mode = ex.mode;
          Object.assign(state.inputs, ex.inputs);
          renderForm();
          run();
        },
      },
      ex.label,
    ),
  );

  mount(
    container,
    h(
      'div',
      { class: 'page' },
      h(
        'div',
        { class: 'page-head' },
        h('span', { class: 'eyebrow' }, 'Pencarian'),
        h('h2', {}, 'Cari akun dan relasi pertemanan'),
        h('p', {}, 'Lihat langkah demi langkah bagaimana binary search menyusutkan rentang pencarian pada data yang sudah terurut.'),
      ),
      h(
        'form',
        { class: 'card search-layout', onsubmit: run, novalidate: true },
        formSlot,
        errorSlot,
        h(
          'div',
          { class: 'toolbar' },
          h('div', { class: 'examples' }, h('span', {}, 'Contoh cepat:'), exampleButtons),
          h('button', { class: 'btn btn-primary', type: 'submit' }, 'Cari'),
        ),
      ),
      results,
    ),
  );
}

/** Menjalankan pencarian sesuai state; mengembalikan kartu hasil atau pesan error. */
function executeSearch(collections) {
  const algos = state.algo === 'both' ? ['iterative', 'recursive'] : [state.algo];

  if (state.mode === 'byId') {
    const q = parseQueryNumber(state.inputs.byId);
    if (q.error) return { error: q.error };
    const c = collections.byId;
    return {
      cards: algos.map((algo) =>
        exactCard(algo, c, q.value, (index) =>
          index >= 0
            ? [h('span', { class: 'badge ok' }, 'Ditemukan'), ` Akun ID ${q.value} ada di indeks ${fmtInt(index)} dan punya ${fmtInt(c.degreeOf.get(q.value))} teman.`]
            : [h('span', { class: 'badge no' }, 'Tidak ada'), ` Tidak ada akun dengan ID ${fmtInt(q.value)}.`],
        ),
      ),
    };
  }

  if (state.mode === 'edges') {
    const a = parseQueryNumber(state.inputs.a);
    const b = parseQueryNumber(state.inputs.b);
    if (a.error) return { error: `Akun A: ${a.error}` };
    if (b.error) return { error: `Akun B: ${b.error}` };
    const pair = normalizePair(a.value, b.value);
    if (!pair) return { error: 'Akun A dan B sama. Sebuah akun tidak berteman dengan dirinya sendiri, pilih dua ID berbeda.' };
    const c = collections.edges;
    return {
      cards: algos.map((algo) =>
        exactCard(algo, c, pair, (index) =>
          index >= 0
            ? [h('span', { class: 'badge ok' }, 'Berteman'), ` Akun ${pair[0]} dan ${pair[1]} berteman (relasi ke-${fmtInt(index + 1)} dari ${fmtInt(c.size)}).`]
            : [h('span', { class: 'badge no' }, 'Tidak berteman'), ` Tidak ada relasi antara akun ${pair[0]} dan ${pair[1]}.`],
        ),
      ),
    };
  }

  const q = parseQueryNumber(state.inputs.byDegree);
  if (q.error) return { error: q.error };
  return { cards: algos.map((algo) => degreeCard(algo, collections.byDegree, q.value)) };
}

const formatItem = (item) => (Array.isArray(item) ? `(${item[0]}, ${item[1]})` : String(item));

/** Kartu hasil pencarian tepat (ID akun atau relasi) beserta tabel langkah. */
function exactCard(algo, collection, target, describe) {
  const { items, compare } = collection;
  const meta = ALGO_META[algo];
  const trace = traceSearch(items, target, compare, algo);
  const ns = measureNs(() => SEARCH[algo](items, target, compare));
  // Pencarian gagal membuat satu pemanggilan tambahan yang langsung berhenti di basis (lo > hi).
  const calls = Math.max(0, ...trace.steps.map((s) => s.depth)) + (trace.index < 0 ? 1 : 0);

  return h(
    'article',
    { class: `card result-card ${meta.cls}` },
    h('div', { class: 'card-head' }, h('span', { class: `badge ${meta.cls}` }, h('span', { class: `dot ${meta.cls}` }), `Binary Search ${meta.label}`)),
    h('p', { class: 'result-summary' }, describe(trace.index)),
    h(
      'div',
      { class: 'metrics' },
      metric('Indeks', trace.index >= 0 ? fmtInt(trace.index) : '−1'),
      metric('Perbandingan', trace.steps.length),
      metric('Waktu / cari', formatDuration(ns)),
      metric(algo === 'recursive' ? 'Pemanggilan fungsi' : 'Iterasi loop', algo === 'recursive' ? calls : trace.steps.length),
    ),
    stepTable(trace, items, algo),
  );
}

function stepTable(trace, items, algo) {
  const n = items.length;
  const decision = (cmp) =>
    cmp === 0 ? h('span', { class: 'decision-eq' }, '= ketemu') : cmp < 0 ? '< target → kanan' : '> target → kiri';

  const rows = trace.steps.map((s, i) =>
    h(
      'tr',
      {},
      h('td', {}, i + 1),
      algo === 'recursive' ? h('td', { class: 'num' }, s.depth) : null,
      h('td', { class: 'num mono' }, `${fmtInt(s.lo)} – ${fmtInt(s.hi)}`),
      h('td', { class: 'num mono' }, fmtInt(s.mid)),
      h('td', { class: 'mono' }, formatItem(items[s.mid])),
      h('td', {}, decision(s.cmp)),
      h(
        'td',
        {},
        h(
          'div',
          { class: 'range-bar', title: `rentang ${s.lo}–${s.hi}` },
          h('span', { class: 'range', style: { left: `${(s.lo / n) * 100}%`, width: `${Math.max(((s.hi - s.lo + 1) / n) * 100, 1.2)}%` } }),
          h('span', { class: 'mid', style: { left: `calc(${(s.mid / n) * 100}% - 1px)` } }),
        ),
      ),
    ),
  );

  return h(
    'div',
    { class: 'steps card flush' },
    h(
      'div',
      { class: 'table-wrap' },
      h(
        'table',
        { class: 'table' },
        h(
          'thead',
          {},
          h(
            'tr',
            {},
            h('th', {}, '#'),
            algo === 'recursive' ? h('th', { class: 'num', title: 'Kedalaman pemanggilan rekursif' }, 'Dlm') : null,
            h('th', { class: 'num' }, 'lo – hi'),
            h('th', { class: 'num' }, 'mid'),
            h('th', {}, 'A[mid]'),
            h('th', {}, 'Keputusan'),
            h('th', {}, 'Rentang'),
          ),
        ),
        h('tbody', {}, rows),
      ),
    ),
    trace.index < 0 ? h('p', { class: 'subtle', style: { padding: '10px 16px' } }, algo === 'recursive' ? 'Pemanggilan terakhir berhenti di basis (lo > hi) → data tidak ditemukan.' : 'Rentang habis (lo > hi) → data tidak ditemukan.') : null,
  );
}

/** Kartu hasil mode jumlah teman: lower bound + upper bound → semua akun dengan jumlah teman tersebut. */
function degreeCard(algo, collection, degree) {
  const { items, compare } = collection;
  const meta = ALGO_META[algo];
  const target = { degree };
  const counter = createCountingCompare(compare);
  const lo = LOWER[algo](items, target, counter.compare);
  const hi = UPPER[algo](items, target, counter.compare);
  const ns = measureNs(() => LOWER[algo](items, target, compare) + UPPER[algo](items, target, compare));
  const matches = items.slice(lo, hi);

  return h(
    'article',
    { class: `card result-card ${meta.cls}` },
    h('div', { class: 'card-head' }, h('span', { class: `badge ${meta.cls}` }, h('span', { class: `dot ${meta.cls}` }), `Lower & Upper Bound ${meta.label}`)),
    h(
      'p',
      { class: 'result-summary' },
      matches.length
        ? [h('span', { class: 'badge ok' }, `${fmtInt(matches.length)} akun`), ` punya tepat ${fmtInt(degree)} teman (indeks ${fmtInt(lo)} – ${fmtInt(hi - 1)}).`]
        : [h('span', { class: 'badge no' }, 'Tidak ada'), ` Tidak ada akun dengan ${fmtInt(degree)} teman.`],
    ),
    h(
      'div',
      { class: 'metrics' },
      metric('Lower bound', fmtInt(lo)),
      metric('Upper bound', fmtInt(hi)),
      metric('Perbandingan', counter.count),
      metric('Waktu / cari', formatDuration(ns)),
    ),
    matches.length
      ? h(
          'div',
          { class: 'field' },
          h('span', { class: 'field-label' }, `ID akun${matches.length > MAX_LISTED ? ` (${MAX_LISTED} pertama)` : ''}`),
          h(
            'div',
            { class: 'account-list' },
            matches.slice(0, MAX_LISTED).map((u) => h('span', { class: 'chip mono' }, u.id)),
          ),
        )
      : null,
    h(
      'p',
      { class: 'subtle' },
      'Jumlah teman bisa kembar, jadi dipakai dua binary search: lower bound (posisi pertama) dan upper bound (setelah posisi terakhir).',
    ),
  );
}

const metric = (label, value) => h('div', { class: 'metric' }, h('span', {}, label), h('strong', {}, value));

/** Contoh kueri yang dihitung dari data agar selalu valid. */
function buildExamples(collections) {
  const top = collections.byDegree.items.at(-1);
  const edge = collections.edges.items[Math.floor(collections.edges.size / 3)];
  const ids = collections.byId.items;
  const maxId = ids.at(-1);
  const lowDegree = collections.byDegree.items[0].degree;
  return [
    { label: `ID ${top.id} (teman terbanyak)`, mode: 'byId', inputs: { byId: String(top.id) } },
    { label: `ID ${maxId + 1} (tidak ada)`, mode: 'byId', inputs: { byId: String(maxId + 1) } },
    { label: `${edge[0]} & ${edge[1]} berteman?`, mode: 'edges', inputs: { a: String(edge[0]), b: String(edge[1]) } },
    { label: `${lowDegree} teman`, mode: 'byDegree', inputs: { byDegree: String(lowDegree) } },
  ];
}

export const _sink = () => sink;
