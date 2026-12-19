import { h, mount, fmtInt, fmtDec } from '../dom.js';

/** Statistik ringkas dataset untuk kartu di Beranda. */
function datasetStats({ users, edges }) {
  const degrees = users.map((u) => u.degree);
  const top = users.reduce((best, u) => (u.degree > best.degree ? u : best), users[0]);
  return {
    accounts: users.length,
    relations: edges.length,
    avgDegree: degrees.reduce((a, b) => a + b, 0) / users.length,
    top,
  };
}

const stat = (label, value, hint) =>
  h('div', { class: 'card stat' }, h('span', { class: 'stat-label' }, label), h('span', { class: 'stat-value' }, value), h('span', { class: 'stat-hint' }, hint));

/** Ilustrasi mini: rentang pencarian yang menyusut setengah setiap langkah. */
function halvingIllustration() {
  const steps = [
    { lo: 0, hi: 15, mid: 7, note: '16 data' },
    { lo: 8, hi: 15, mid: 11, note: '8 data' },
    { lo: 8, hi: 10, mid: 9, note: '3 data' },
    { lo: 10, hi: 10, mid: 10, note: 'ketemu', found: true },
  ];
  return h(
    'div',
    { class: 'halving', 'aria-hidden': 'true' },
    steps.map((s, i) =>
      h(
        'div',
        { class: 'halving-row' },
        h('span', { class: 'halving-step' }, `#${i + 1}`),
        h(
          'div',
          { class: 'halving-cells' },
          Array.from({ length: 16 }, (_, k) =>
            h('span', { class: ['cell', k >= s.lo && k <= s.hi ? 'active' : '', k === s.mid ? (s.found ? 'found' : 'mid') : ''].join(' ') }),
          ),
        ),
        h('span', { class: 'halving-note' }, s.note),
      ),
    ),
  );
}

export function render(container, { dataset }) {
  const s = datasetStats(dataset);
  const linearWorst = s.relations;
  const binaryWorst = Math.floor(Math.log2(s.relations)) + 1;

  mount(
    container,
    h(
      'div',
      { class: 'page' },
      h(
        'section',
        { class: 'hero card' },
        h(
          'div',
          { class: 'hero-text' },
          h('span', { class: 'eyebrow' }, 'Tugas Besar AKA · Topik 160'),
          h('h1', {}, 'Binary Search pada graf sosial Facebook'),
          h(
            'p',
            { class: 'lead' },
            'Mencari akun dan relasi pertemanan secara cepat pada data Stanford SNAP ego-Facebook yang sudah diurutkan, lalu membandingkan efisiensi versi ',
            h('strong', { class: 'iter-text' }, 'iteratif'),
            ' dan ',
            h('strong', { class: 'rec-text' }, 'rekursif'),
            '.',
          ),
          h(
            'div',
            { class: 'hero-actions' },
            h('a', { class: 'btn btn-primary', href: '#/cari' }, 'Coba pencarian'),
            h('a', { class: 'btn', href: '#/benchmark' }, 'Jalankan benchmark'),
          ),
        ),
        h(
          'div',
          { class: 'hero-visual' },
          halvingIllustration(),
          h(
            'div',
            { class: 'hero-compare' },
            h('div', {}, h('span', { class: 'subtle' }, 'Cek "apakah A berteman dengan B?"')),
            h(
              'div',
              { class: 'compare-row' },
              h('span', {}, 'Pencarian linear'),
              h('strong', { class: 'mono' }, `${fmtInt(linearWorst)} langkah`),
            ),
            h(
              'div',
              { class: 'compare-row strong' },
              h('span', {}, 'Binary search'),
              h('strong', { class: 'mono' }, `${binaryWorst} langkah`),
            ),
          ),
        ),
      ),

      h(
        'section',
        { class: 'grid grid-4' },
        stat('Akun (node)', fmtInt(s.accounts), 'Pengguna dalam 10 ego network'),
        stat('Relasi pertemanan', fmtInt(s.relations), 'Graf tak berarah'),
        stat('Rata-rata teman', fmtDec(s.avgDegree), 'Jumlah relasi per akun'),
        stat('Teman terbanyak', fmtInt(s.top.degree), `Dimiliki akun ID ${s.top.id}`),
      ),

      h(
        'section',
        { class: 'grid grid-3' },
        featureCard('1', 'Urutkan data', 'Akun diurutkan berdasarkan ID atau jumlah teman; relasi diurutkan per pasangan (A, B).'),
        featureCard('2', 'Bandingkan dengan tengah', 'Ambil elemen tengah. Jika lebih kecil dari target, buang separuh kiri; jika lebih besar, buang separuh kanan.'),
        featureCard('3', 'Ulangi sampai ketemu', 'Rentang menyusut setengah setiap langkah, sehingga paling banyak ⌊log₂ n⌋ + 1 perbandingan.'),
      ),

      h(
        'section',
        { class: 'grid grid-2' },
        algoCard('iter', 'Iteratif', 'Memakai perulangan while dengan dua penanda lo dan hi.', [
          ['Waktu', 'O(log n)'],
          ['Ruang tambahan', 'O(1)'],
          ['Best case', 'O(1)'],
        ]),
        algoCard('rec', 'Rekursif', 'Fungsi memanggil dirinya sendiri pada separuh data yang tersisa.', [
          ['Waktu', 'O(log n)'],
          ['Ruang tambahan', 'O(log n) — call stack'],
          ['Rekurensi', 'T(n) = T(n/2) + c'],
        ]),
      ),
    ),
  );
}

function featureCard(num, title, text) {
  return h('div', { class: 'card feature' }, h('span', { class: 'feature-num' }, num), h('h3', {}, title), h('p', { class: 'muted' }, text));
}

function algoCard(cls, title, text, facts) {
  return h(
    'div',
    { class: `card algo-card ${cls}` },
    h('div', { class: 'card-head' }, h('div', {}, h('span', { class: `badge ${cls}` }, h('span', { class: `dot ${cls}` }), title), h('p', {}, text))),
    h(
      'dl',
      { class: 'facts' },
      facts.map(([k, v]) => [h('dt', {}, k), h('dd', { class: 'mono' }, v)]),
    ),
  );
}
