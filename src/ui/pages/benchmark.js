import { DEFAULT_SIZES, toCsv } from '../../bench/runBenchmark.js';
import { SCENARIOS } from '../../bench/scenarios.js';
import { meanSlowdown, growth, slowdownPhrase } from '../../bench/stats.js';
import { renderTimeChart, renderComparisonChart } from '../charts.js';
import { h, mount, fmtInt, fmtDec, fmtNum, segmented, ALGO_META } from '../dom.js';
import { formatDuration, percentSlower } from '../format.js';
import { parseSizes } from '../parseSizes.js';
import { activeResults, setLastRun } from '../results.js';

const COLLECTIONS = [
  { value: 'edges', label: 'Relasi (88.234)' },
  { value: 'byId', label: 'Akun ID (4.039)' },
];
const ALGO_OPTIONS = [
  { value: 'iterative', label: 'Iteratif', dot: 'iter' },
  { value: 'recursive', label: 'Rekursif', dot: 'rec' },
];
const SCENARIO_OPTIONS = Object.entries(SCENARIOS).map(([value, label]) => ({ value, label: label.replace(' case', '') }));

// Pengaturan disimpan di modul agar tetap ada saat pindah tab.
const settings = {
  algorithms: ['iterative', 'recursive'],
  collectionKey: 'edges',
  scenarios: ['best', 'average', 'worst'],
  sizes: [...DEFAULT_SIZES],
  rounds: 7,
};
const view = { scenario: 'worst', logX: true, showReference: true };
let worker = null;

export function render(container, { collections }) {
  let charts = [];
  const controlsSlot = h('aside', { class: 'bench-controls' });
  const resultsSlot = h('section', { class: 'bench-results', 'aria-live': 'polite' });

  const destroyCharts = () => {
    charts.forEach((c) => c.destroy());
    charts = [];
  };

  // Gambar ulang grafik saat tema berubah agar warnanya ikut.
  const onTheme = () => renderResults();
  window.addEventListener('themechange', onTheme);
  // Saat meninggalkan halaman: lepas listener, hentikan benchmark yang berjalan, dan bersihkan grafik.
  window.addEventListener(
    'hashchange',
    () => {
      window.removeEventListener('themechange', onTheme);
      worker?.terminate();
      worker = null;
      destroyCharts();
    },
    { once: true },
  );

  // ---------- Panel kontrol ----------
  const sizeInput = h('input', { class: 'input', placeholder: 'tambah n, mis. 3000', inputmode: 'numeric', 'aria-label': 'Tambah ukuran input' });
  const sizeWarnings = h('div', { class: 'field-error', role: 'status' });
  const chipsSlot = h('div', { class: 'chips' });
  const runBtn = h('button', { class: 'btn btn-primary btn-block', type: 'button', onclick: start }, 'Jalankan benchmark');
  const progressSlot = h('div');

  const maxSize = () => collections[settings.collectionKey].size;

  function renderChips() {
    mount(
      chipsSlot,
      settings.sizes.map((n) =>
        h(
          'button',
          {
            class: 'chip',
            type: 'button',
            title: `Hapus n = ${fmtInt(n)}`,
            'aria-label': `Hapus ukuran n = ${fmtInt(n)}`,
            onclick: () => {
              if (settings.sizes.length === 1) return;
              settings.sizes = settings.sizes.filter((x) => x !== n);
              renderChips();
            },
          },
          fmtInt(n),
          h('span', { class: 'x', 'aria-hidden': 'true' }, '×'),
        ),
      ),
    );
  }

  function addSizes() {
    const { sizes, warnings } = parseSizes(sizeInput.value, maxSize());
    for (const n of sizes) if (settings.sizes.includes(n)) warnings.push(`Ukuran ${fmtInt(n)} sudah ada`);
    settings.sizes = parseSizes([...settings.sizes, ...sizes], maxSize()).sizes;
    mount(sizeWarnings, warnings.join(' · '));
    sizeInput.value = '';
    renderChips();
  }
  sizeInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addSizes();
    }
  });

  function clampSizesToCollection() {
    // Ukuran yang melebihi data dibuang, dan n maksimum koleksi selalu ikut diukur.
    const { sizes, warnings } = parseSizes(settings.sizes, maxSize());
    const added = !sizes.includes(maxSize());
    settings.sizes = added ? [...sizes, maxSize()] : sizes;
    const notes = [];
    if (warnings.length) notes.push(`Ukuran di atas ${fmtInt(maxSize())} dihapus.`);
    if (added) notes.push(`n maksimum ${fmtInt(maxSize())} ditambahkan.`);
    mount(sizeWarnings, notes.join(' '));
    renderChips();
  }

  const roundsInput = h('input', {
    class: 'input',
    type: 'number',
    min: 3,
    max: 21,
    step: 2,
    value: settings.rounds,
    onchange: (e) => {
      const v = Math.round(Number(e.target.value));
      settings.rounds = Number.isFinite(v) ? Math.min(21, Math.max(3, v)) : 7;
      e.target.value = settings.rounds;
    },
  });

  mount(
    controlsSlot,
    h(
      'div',
      { class: 'card grid', style: { gap: '20px' } },
      h('div', {}, h('h3', {}, 'Pengaturan'), h('p', { class: 'subtle' }, 'Atur lalu jalankan di browser kamu.')),
      field(
        'Algoritma',
        segmented({ options: ALGO_OPTIONS, value: settings.algorithms, multiple: true, block: true, label: 'Algoritma', onChange: (v) => (settings.algorithms = v) }),
      ),
      field(
        'Jenis data',
        segmented({
          options: COLLECTIONS,
          value: settings.collectionKey,
          block: true,
          label: 'Jenis data',
          onChange: (v) => {
            settings.collectionKey = v;
            clampSizesToCollection();
          },
        }),
      ),
      field(
        'Skenario',
        segmented({ options: SCENARIO_OPTIONS, value: settings.scenarios, multiple: true, block: true, label: 'Skenario', onChange: (v) => (settings.scenarios = v) }),
        'Best: target di tengah · Worst: target tidak ada · Average: target acak',
      ),
      h(
        'div',
        { class: 'field' },
        h(
          'div',
          { class: 'toolbar' },
          h('span', { class: 'field-label' }, 'Ukuran input (n)'),
          h(
            'button',
            {
              class: 'btn btn-ghost btn-sm',
              type: 'button',
              onclick: () => {
                settings.sizes = parseSizes(DEFAULT_SIZES, maxSize()).sizes;
                if (!settings.sizes.includes(maxSize())) settings.sizes.push(maxSize());
                mount(sizeWarnings);
                renderChips();
              },
            },
            'Reset',
          ),
        ),
        chipsSlot,
        h('div', { class: 'input-row' }, sizeInput, h('button', { class: 'btn', type: 'button', onclick: addSizes }, 'Tambah')),
        sizeWarnings,
      ),
      field('Ronde pengukuran', roundsInput, 'Median dari beberapa ronde agar tahan gangguan.'),
      runBtn,
      progressSlot,
    ),
  );
  renderChips();

  // ---------- Menjalankan benchmark di Web Worker ----------
  function start() {
    worker?.terminate();
    worker = new Worker(new URL('../../bench/worker.js', import.meta.url), { type: 'module' });
    const job = { ...settings, sizes: [...settings.sizes], datasetUrl: new URL('data/ego-facebook.json', document.baseURI).href };
    runBtn.disabled = true;
    showProgress(0, job.sizes.length * job.scenarios.length);

    worker.onmessage = ({ data }) => {
      if (data.type === 'progress') showProgress(data.done, data.total, data.n, data.scenario);
      else if (data.type === 'done') {
        finish();
        setLastRun({ collectionKey: job.collectionKey, rows: data.rows, algorithms: job.algorithms, scenarios: job.scenarios, date: new Date() });
        if (!job.scenarios.includes(view.scenario)) view.scenario = job.scenarios.at(-1);
        renderResults();
      } else if (data.type === 'error') {
        finish();
        mount(progressSlot, h('div', { class: 'alert danger', role: 'alert' }, `Benchmark gagal: ${data.message}`));
      }
    };
    worker.onerror = (event) => {
      finish();
      mount(progressSlot, h('div', { class: 'alert danger', role: 'alert' }, `Benchmark gagal: ${event.message || 'worker error'}`));
    };
    worker.postMessage(job);
  }

  function cancel() {
    finish();
    mount(progressSlot, h('div', { class: 'alert warning' }, 'Benchmark dibatalkan. Hasil sebelumnya tetap ditampilkan.'));
  }

  function finish() {
    worker?.terminate();
    worker = null;
    runBtn.disabled = false;
    mount(progressSlot);
  }

  function showProgress(done, total, n, scenario) {
    const pct = total ? Math.round((done / total) * 100) : 0;
    mount(
      progressSlot,
      h(
        'div',
        { class: 'grid', style: { gap: '8px' } },
        h(
          'div',
          { class: 'toolbar' },
          h('span', { class: 'subtle' }, done ? `n = ${fmtInt(n)} · ${SCENARIOS[scenario]} (${done}/${total})` : 'Menyiapkan data…'),
          h('strong', { class: 'mono' }, `${pct}%`),
        ),
        h('div', { class: 'progress', role: 'progressbar', 'aria-valuenow': pct, 'aria-valuemin': 0, 'aria-valuemax': 100 }, h('span', { style: { width: `${pct}%` } })),
        h('button', { class: 'btn btn-danger btn-sm', type: 'button', onclick: cancel }, 'Batalkan'),
      ),
    );
  }

  // ---------- Hasil ----------
  function renderResults() {
    destroyCharts();
    const result = activeResults();
    const { rows, algorithms } = result;
    const scenarios = result.scenarios;
    if (!scenarios.includes(view.scenario)) view.scenario = scenarios.at(-1);
    const collectionLabel = collections[result.collectionKey].label;

    const timeCanvas = h('canvas', { role: 'img', 'aria-label': 'Grafik waktu per pencarian terhadap ukuran input' });
    const cmpCanvas = h('canvas', { role: 'img', 'aria-label': 'Grafik jumlah perbandingan terhadap ukuran input' });

    const drawCharts = () => {
      destroyCharts();
      const opts = { scenario: view.scenario, algorithms, logX: view.logX };
      // Best case Θ(1): kurva acuan c·log₂n tidak relevan, jadi hanya ditampilkan untuk average/worst.
      const showReference = view.showReference && view.scenario !== 'best';
      charts = [renderTimeChart(timeCanvas, rows, { ...opts, showReference }), renderComparisonChart(cmpCanvas, rows, opts)];
    };

    const toggle = (label, key) =>
      h(
        'label',
        { class: 'toggle' },
        h('input', {
          type: 'checkbox',
          checked: view[key],
          onchange: (e) => {
            view[key] = e.target.checked;
            drawCharts();
          },
        }),
        label,
      );

    const scenarioTabs = segmented({
      options: SCENARIO_OPTIONS.filter((o) => scenarios.includes(o.value)),
      value: view.scenario,
      label: 'Skenario yang ditampilkan',
      onChange: (v) => {
        view.scenario = v;
        renderResults();
      },
    });

    mount(
      resultsSlot,
      h(
        'div',
        { class: `alert ${result.source === 'browser' ? 'info' : ''} source-note` },
        result.source === 'browser'
          ? `Hasil benchmark di browser kamu · ${collectionLabel} · ${result.date.toLocaleTimeString('id-ID')}`
          : `Menampilkan hasil tersimpan dari Node.js (${collectionLabel}). Tekan "Jalankan benchmark" untuk mengukur di perangkat ini.`,
      ),
      insights(rows, algorithms, view.scenario),
      h(
        'div',
        { class: 'card' },
        h(
          'div',
          { class: 'card-head' },
          h('div', {}, h('h3', {}, 'Running time'), h('p', {}, 'Median waktu satu kali pencarian. Garis putus-putus = kurva c·log₂n hasil fitting.')),
          scenarioTabs,
        ),
        h('div', { class: 'chart-box' }, timeCanvas),
        h(
          'div',
          { class: 'toolbar', style: { marginTop: '12px' } },
          h('div', { class: 'chips' }, toggle('Sumbu x logaritmik', 'logX'), toggle('Kurva acuan c·log₂n', 'showReference')),
          h('button', { class: 'btn btn-sm', type: 'button', onclick: () => downloadPng(charts[0], `running-time-${view.scenario}.png`) }, 'Unduh PNG'),
        ),
      ),
      h(
        'div',
        { class: 'card' },
        h(
          'div',
          { class: 'card-head' },
          h('div', {}, h('h3', {}, 'Jumlah perbandingan'), h('p', {}, 'Operasi dasar binary search. Iteratif dan rekursif selalu sama dan mengikuti ⌊log₂ n⌋ + 1 pada worst case.')),
          h('button', { class: 'btn btn-sm', type: 'button', onclick: () => downloadPng(charts[1], `perbandingan-${view.scenario}.png`) }, 'Unduh PNG'),
        ),
        h('div', { class: 'chart-box sm' }, cmpCanvas),
      ),
      resultTable(rows, algorithms, view.scenario, () => downloadCsv(rows, result.collectionKey)),
    );
    drawCharts();
  }

  mount(
    container,
    h(
      'div',
      { class: 'page' },
      h(
        'div',
        { class: 'page-head' },
        h('span', { class: 'eyebrow' }, 'Benchmark'),
        h('h2', {}, 'Running time iteratif vs rekursif'),
        h('p', {}, 'Setiap ukuran n diukur dengan 1.024 target, diulang sampai satu batch ≥ 5 ms, lalu diambil median dari beberapa ronde.'),
      ),
      h('div', { class: 'bench-layout' }, controlsSlot, resultsSlot),
    ),
  );
  renderResults();
}

function field(label, control, hint) {
  return h('div', { class: 'field' }, h('span', { class: 'field-label' }, label), control, hint ? h('span', { class: 'field-hint' }, hint) : null);
}

function insights(rows, algorithms, scenario) {
  const both = algorithms.length === 2;
  const slow = both ? meanSlowdown(rows, scenario) : null;
  const g = growth(rows, scenario, algorithms[0]);
  const maxN = Math.max(...rows.map((r) => r.n));
  const maxCmp = Math.max(...rows.filter((r) => r.scenario === scenario).map((r) => r.comparisons));
  const card = (label, value, hint) =>
    h('div', { class: 'card stat insight' }, h('span', { class: 'stat-label' }, label), h('span', { class: 'stat-value' }, value), h('span', { class: 'stat-hint' }, hint));

  return h(
    'div',
    { class: 'insight-grid' },
    card(
      'Rekursif vs iteratif',
      slow === null ? '—' : `${slow > 0 ? '+' : ''}${fmtDec(slow)}%`,
      slow === null ? 'Pilih kedua algoritma untuk membandingkan' : `Rekursif ${slowdownPhrase(slow)} rata-rata (${SCENARIOS[scenario]})`,
    ),
    card(
      'Pertumbuhan',
      g ? `×${fmtDec(g.timeFactor)}` : '—',
      g ? `Waktu saat n naik ×${fmtInt(Math.round(g.nFactor))} (${fmtInt(g.nFrom)} → ${fmtInt(g.nTo)})` : 'Butuh minimal dua ukuran n',
    ),
    card('Perbandingan maks.', fmtNum(maxCmp), `Pada n = ${fmtInt(maxN)} · ⌊log₂ n⌋ + 1 = ${Math.floor(Math.log2(maxN)) + 1}`),
  );
}

function resultTable(rows, algorithms, scenario, onCsv) {
  const both = algorithms.length === 2;
  const byN = new Map();
  for (const r of rows.filter((x) => x.scenario === scenario)) {
    if (!byN.has(r.n)) byN.set(r.n, {});
    byN.get(r.n)[r.algorithm] = r;
  }
  const ns = [...byN.keys()].sort((a, b) => a - b);

  const body = ns.map((n) => {
    const row = byN.get(n);
    const diff = both ? percentSlower(row.iterative.nsPerSearch, row.recursive.nsPerSearch) : null;
    return h(
      'tr',
      {},
      h('td', { class: 'num' }, fmtInt(n)),
      algorithms.map((a) => h('td', { class: `num ${ALGO_META[a].cls}-col` }, formatDuration(row[a].nsPerSearch))),
      both ? h('td', { class: 'num' }, diff === null ? '—' : `${diff > 0 ? '+' : ''}${fmtDec(diff)}%`) : null,
      h('td', { class: 'num' }, fmtNum(row[algorithms[0]].comparisons)),
      h('td', { class: 'num subtle' }, Math.floor(Math.log2(n)) + 1),
    );
  });

  return h(
    'div',
    { class: 'card flush' },
    h(
      'div',
      { class: 'card-head', style: { padding: '20px 24px 0' } },
      h('div', {}, h('h3', {}, 'Tabel perbandingan'), h('p', {}, `${SCENARIOS[scenario]} · waktu per pencarian (median)`)),
      h('button', { class: 'btn btn-sm', type: 'button', onclick: onCsv }, 'Unduh CSV'),
    ),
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
            h('th', { class: 'num' }, 'n'),
            algorithms.map((a) => h('th', { class: 'num' }, ALGO_META[a].label)),
            both ? h('th', { class: 'num' }, 'Selisih') : null,
            h('th', { class: 'num' }, 'Perbandingan'),
            h('th', { class: 'num' }, '⌊log₂ n⌋+1'),
          ),
        ),
        h('tbody', {}, body),
      ),
    ),
  );
}

function downloadBlob(content, filename, type) {
  const url = typeof content === 'string' && content.startsWith('data:') ? content : URL.createObjectURL(new Blob([content], { type }));
  const a = h('a', { href: url, download: filename });
  document.body.append(a);
  a.click();
  a.remove();
  if (!url.startsWith('data:')) setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function downloadCsv(rows, key) {
  downloadBlob(toCsv(rows), `benchmark-${key}.csv`, 'text/csv');
}

function downloadPng(chart, filename) {
  if (chart) downloadBlob(chart.toBase64Image('image/png', 1), filename);
}
