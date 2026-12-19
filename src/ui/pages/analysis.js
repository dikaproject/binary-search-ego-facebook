import katex from 'katex';
import 'katex/dist/katex.min.css';
import { meanSlowdown, growth, slowdownPhrase } from '../../bench/stats.js';
import { h, mount, fmtInt, fmtDec, fmtNum } from '../dom.js';
import { activeResults } from '../results.js';
import { PSEUDO_ITERATIVE, PSEUDO_RECURSIVE, TEX, COMPLEXITY_TABLE } from '../content.js';

const tex = (latex) => h('div', { class: 'math-block', html: katex.renderToString(latex, { displayMode: true, throwOnError: false }) });

export function render(container) {
  const result = activeResults();
  const { rows } = result;
  const both = result.algorithms.length === 2;
  const slowdown = Object.fromEntries(['best', 'average', 'worst'].map((s) => [s, both ? meanSlowdown(rows, s) : null]));
  const gIter = growth(rows, 'worst', result.algorithms[0]);
  const fmtPct = (v) => (v === null || v === undefined ? '—' : `${v > 0 ? '+' : ''}${fmtDec(v)}%`);
  const order = scenarioOrder(rows);

  mount(
    container,
    h(
      'div',
      { class: 'page' },
      h(
        'div',
        { class: 'page-head' },
        h('span', { class: 'eyebrow' }, 'Analisis'),
        h('h2', {}, 'Analisis kompleksitas waktu'),
        h('p', {}, 'Ukuran masukan n = jumlah data terurut yang dicari. Operasi dasar = satu perbandingan elemen tengah dengan target.'),
      ),

      h(
        'section',
        { class: 'grid grid-2' },
        h(
          'div',
          { class: 'card prose' },
          h('span', { class: 'badge iter' }, h('span', { class: 'dot iter' }), 'Iteratif'),
          h('h3', {}, 'Menghitung jumlah iterasi loop'),
          h('p', { class: 'muted' }, 'Setiap iterasi membuang separuh rentang. Loop berhenti ketika rentang tinggal satu elemen atau kosong:'),
          tex(TEX.iterLoop),
          h('p', { class: 'muted' }, 'Jumlah perbandingan pada kasus terburuk:'),
          tex(TEX.iterWorst),
          h('p', { class: 'muted' }, 'Hanya memakai variabel lo, hi, dan mid → ruang tambahan O(1).'),
        ),
        h(
          'div',
          { class: 'card prose' },
          h('span', { class: 'badge rec' }, h('span', { class: 'dot rec' }), 'Rekursif'),
          h('h3', {}, 'Relasi rekurensi'),
          h('p', { class: 'muted' }, 'Setiap pemanggilan melakukan satu perbandingan (konstanta c) lalu memanggil dirinya pada separuh data:'),
          tex(TEX.recRelation),
          h('p', { class: 'muted' }, 'Metode substitusi mundur (iterasi):'),
          tex(TEX.recSubstitution),
          h('p', { class: 'muted' }, 'Dikonfirmasi dengan Teorema Master:'),
          tex(TEX.master),
          h('p', { class: 'muted' }, 'Setiap pemanggilan menyimpan frame di call stack sampai kedalaman log₂ n → ruang tambahan O(log n).'),
        ),
      ),

      h(
        'section',
        { class: 'grid grid-2' },
        h('div', { class: 'card prose' }, h('h3', {}, 'Pseudocode iteratif'), h('pre', { class: 'code' }, PSEUDO_ITERATIVE)),
        h('div', { class: 'card prose' }, h('h3', {}, 'Pseudocode rekursif'), h('pre', { class: 'code' }, PSEUDO_RECURSIVE)),
      ),

      h(
        'section',
        { class: 'card flush' },
        h('div', { class: 'card-head', style: { padding: '20px 24px 0' } }, h('div', {}, h('h3', {}, 'Ringkasan kelas kompleksitas'))),
        h(
          'div',
          { class: 'table-wrap' },
          h(
            'table',
            { class: 'table' },
            h('thead', {}, h('tr', {}, h('th', {}, 'Kasus'), h('th', {}, 'Iteratif'), h('th', {}, 'Rekursif'), h('th', { class: 'num' }, 'Selisih rekursif (empiris)'))),
            h(
              'tbody',
              {},
              COMPLEXITY_TABLE.map(([label, it, rec], i) =>
                h(
                  'tr',
                  {},
                  h('td', {}, label),
                  h('td', { class: 'mono iter-col' }, it),
                  h('td', { class: 'mono rec-col' }, rec),
                  h('td', { class: 'num' }, i < 3 ? fmtPct(slowdown[['best', 'average', 'worst'][i]]) : '—'),
                ),
              ),
            ),
          ),
        ),
      ),

      h(
        'section',
        { class: 'card prose' },
        h('h3', {}, 'Temuan empiris'),
        h('p', { class: 'subtle' }, result.source === 'browser' ? 'Dari benchmark terakhir di browser ini.' : 'Dari hasil tersimpan `npm run bench` (Node.js).'),
        h(
          'ul',
          {},
          gIter
            ? h(
                'li',
                {},
                `Worst case: saat n naik ×${fmtInt(Math.round(gIter.nFactor))} (${fmtInt(gIter.nFrom)} → ${fmtInt(gIter.nTo)}), jumlah perbandingan hanya naik dari ${fmtNum(gIter.comparisonsFrom)} ke ${fmtNum(gIter.comparisonsTo)} dan waktu naik ×${fmtDec(gIter.timeFactor)}. Ini pola logaritmik, bukan linear.`,
              )
            : null,
          h('li', {}, 'Jumlah perbandingan iteratif dan rekursif selalu identik karena keduanya membelah rentang dengan cara yang sama.'),
          both
            ? h(
                'li',
                {},
                `Rata-rata semua n, rekursif ${slowdownPhrase(slowdown.worst)} (worst), ${slowdownPhrase(slowdown.average)} (average), dan ${slowdownPhrase(slowdown.best)} (best) dibanding iteratif. Selisih ini berasal dari biaya setiap pemanggilan fungsi: menyiapkan frame, menyalin parameter, dan kembali dari fungsi.`,
              )
            : null,
          h('li', {}, order),
        ),
      ),

      h(
        'section',
        { class: 'card prose conclusion' },
        h('h3', {}, 'Kesimpulan'),
        h(
          'p',
          {},
          'Binary search iteratif dan rekursif berada di kelas kompleksitas waktu yang sama, Θ(log n), sehingga keduanya sangat efisien untuk mencari akun dan relasi pada graf sosial yang sudah terurut. Untuk kasus ini versi iteratif lebih tepat: konstanta waktunya lebih kecil dan ruang tambahannya O(1). Versi rekursif unggul dalam keterbacaan karena langsung mencerminkan definisi divide and conquer, tetapi membayar biaya pemanggilan fungsi dan ruang O(log n).',
        ),
      ),
    ),
  );
}

/** Kalimat urutan waktu best/average/worst pada n terbesar, dibangun dari data. */
function scenarioOrder(rows) {
  const maxN = Math.max(...rows.map((r) => r.n));
  const algorithm = rows.find((r) => r.n === maxN)?.algorithm ?? 'iterative';
  const t = (s) => rows.find((r) => r.n === maxN && r.scenario === s && r.algorithm === algorithm)?.nsPerSearch;
  const [best, average, worst] = [t('best'), t('average'), t('worst')];
  if ([best, average, worst].some((v) => v === undefined)) return 'Jalankan ketiga skenario untuk membandingkan best, average, dan worst case.';
  if (worst >= average && average >= best) {
    return `Pada n = ${fmtInt(maxN)}, urutan waktunya best (${fmtDec(best)} ns) < average (${fmtDec(average)} ns) < worst (${fmtDec(worst)} ns), sejalan dengan jumlah perbandingannya (1 < ±log₂ n − 1 < ⌊log₂ n⌋ + 1).`;
  }
  return `Pada n = ${fmtInt(maxN)}: best ${fmtDec(best)} ns, average ${fmtDec(average)} ns, worst ${fmtDec(worst)} ns. Urutannya bisa berbeda dari jumlah perbandingan karena efek cache dan prediksi percabangan CPU.`;
}
