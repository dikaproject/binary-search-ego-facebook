// Poster (= laporan) — semua angka diambil dari results/benchmark.json (hasil `npm run bench`).
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/700.css';
import '@fontsource/jetbrains-mono/400.css';
import '@fontsource/jetbrains-mono/600.css';
import 'katex/dist/katex.min.css';
import '../src/styles/tokens.css';
import './poster.css';

import katex from 'katex';
import results from '../results/benchmark.json';
import { meanSlowdown, growth, slowdownPhrase } from '../src/bench/stats.js';
import { h, mount, fmtInt, fmtDec, fmtNum } from '../src/ui/dom.js';
import { renderTimeChart, renderComparisonChart } from '../src/ui/charts.js';
import { TEAM } from './members.js';

document.documentElement.dataset.theme = 'dark';

const rows = results.results.edges;
const meta = results.meta;
const slow = { best: meanSlowdown(rows, 'best'), average: meanSlowdown(rows, 'average'), worst: meanSlowdown(rows, 'worst') };
const gWorst = growth(rows, 'worst', 'iterative');
const TABLE_SIZES = [10, 100, 1000, 10000, 50000, 88234];

const tex = (latex, display = true) => h('div', { class: 'math', html: katex.renderToString(latex, { displayMode: display, throwOnError: false }) });
const section = (num, title, ...children) => h('section', { class: 'block' }, h('h2', {}, h('span', { class: 'num' }, num), title), ...children);

function find(n, scenario, algorithm) {
  return rows.find((r) => r.n === n && r.scenario === scenario && r.algorithm === algorithm);
}

const timeCanvas = h('canvas');
const avgCanvas = h('canvas');
const cmpCanvas = h('canvas');

mount(
  document.getElementById('poster'),
  h(
    'article',
    { class: 'poster' },
    // ---------- Header ----------
    h(
      'header',
      { class: 'poster-head' },
      h(
        'div',
        { class: 'title-wrap' },
        h('p', { class: 'kicker' }, `Tugas Besar ${TEAM.course} · ${TEAM.semester}`),
        h('h1', {}, 'Binary Search Iteratif vs Rekursif untuk Pencarian Akun dan Relasi Pertemanan pada Graf Sosial Facebook'),
        h('p', { class: 'sub' }, 'Studi kasus dataset Stanford SNAP ego-Facebook · 4.039 akun · 88.234 relasi'),
      ),
      h(
        'div',
        { class: 'team' },
        h('p', { class: 'label' }, `Kelompok ${TEAM.className} · Dosen ${TEAM.lecturer}`),
        h(
          'ul',
          {},
          TEAM.members.map((m) => h('li', {}, h('span', {}, m.name), h('span', { class: 'mono nim' }, m.nim))),
        ),
      ),
    ),

    // ---------- Baris 1 ----------
    h(
      'div',
      { class: 'row cols-3' },
      section(
        '01',
        'Studi kasus',
        h(
          'p',
          {},
          'Platform media sosial menyimpan jutaan akun dan relasi pertemanan. Pertanyaan seperti "apakah akun A berteman dengan B?" atau "siapa saja yang punya tepat k teman?" harus dijawab cepat setiap kali halaman profil dibuka.',
        ),
        h(
          'p',
          {},
          'Data akun diurutkan berdasarkan ID atau jumlah teman, dan relasi diurutkan per pasangan (A, B). Pada data terurut, binary search cukup memeriksa ',
          h('strong', {}, '17 elemen'),
          ' untuk menjawab pertanyaan pada 88.234 relasi, dibanding hingga 88.234 elemen dengan pencarian linear.',
        ),
      ),
      section(
        '02',
        'Data dan metode',
        h(
          'ul',
          {},
          h('li', {}, h('strong', {}, 'Dataset: '), 'SNAP ego-Facebook, graf tak berarah (jumlah teman = padanan jumlah follower).'),
          h('li', {}, h('strong', {}, 'Input size n: '), '1 sampai 88.234 relasi (14 ukuran), diambil berjarak rata agar tetap terurut.'),
          h('li', {}, h('strong', {}, 'Skenario: '), 'best (target di tengah), average (target acak), worst (target tidak ada).'),
          h('li', {}, h('strong', {}, 'Pengukuran: '), `1.024 target per n, batch ≥ 5 ms, median dari ${meta.rounds} ronde, urutan algoritma diselang-seling.`),
          h('li', {}, h('strong', {}, 'Operasi dasar: '), 'satu perbandingan A[mid] dengan target.'),
        ),
      ),
      section(
        '03',
        'Kompleksitas teoretis',
        h('p', { class: 'muted' }, 'Iteratif — jumlah iterasi pada worst case:'),
        tex(String.raw`C(n) = C\left(\lfloor n/2 \rfloor\right) + 1 \Rightarrow \lfloor \log_2 n \rfloor + 1`),
        h('p', { class: 'muted' }, 'Rekursif — relasi rekurensi dan substitusi mundur:'),
        tex(String.raw`T(n) = T(n/2) + c = T(n/2^k) + kc,\; k = \log_2 n`),
        h('p', { class: 'muted' }, 'Teorema Master (a = 1, b = 2, f(n) = Θ(1), kasus 2):'),
        tex(String.raw`T(n) = \Theta(\log n)`),
      ),
    ),

    // ---------- Baris 2: algoritma ----------
    h(
      'div',
      { class: 'row cols-2' },
      section(
        '04',
        'Algoritma iteratif',
        h(
          'ol',
          { class: 'steps iter' },
          h('li', {}, 'Tetapkan batas kiri di awal data dan batas kanan di akhir data.'),
          h('li', {}, 'Selama rentang belum kosong, ambil elemen di tengahnya.'),
          h('li', {}, 'Jika sama dengan target, kembalikan posisinya.'),
          h('li', {}, 'Jika lebih kecil, buang separuh kiri; jika lebih besar, buang separuh kanan.'),
          h('li', {}, 'Ulangi dengan perulangan; rentang habis berarti target tidak ada.'),
        ),
        h('p', { class: 'note' }, 'Hanya butuh tiga penanda posisi (kiri, tengah, kanan) → ruang tambahan O(1).'),
      ),
      section(
        '05',
        'Algoritma rekursif',
        h(
          'ol',
          { class: 'steps rec' },
          h('li', {}, 'Basis: rentang kosong berarti target tidak ada.'),
          h('li', {}, 'Ambil elemen di tengah rentang.'),
          h('li', {}, 'Jika sama dengan target, kembalikan posisinya.'),
          h('li', {}, 'Jika lebih kecil, panggil fungsi yang sama pada separuh kanan; jika lebih besar, pada separuh kiri.'),
          h('li', {}, 'Hasil dari pemanggilan terdalam diteruskan kembali ke pemanggil awal.'),
        ),
        h('p', { class: 'note' }, 'Tiap pemanggilan menyimpan satu frame di call stack (±log₂ n tingkat) → ruang tambahan O(log n).'),
      ),
    ),

    // ---------- Baris 3: grafik ----------
    h(
      'section',
      { class: 'block results' },
      h('h2', {}, h('span', { class: 'num' }, '06'), 'Hasil: running time dan jumlah perbandingan'),
      h(
        'div',
        { class: 'chart-grid' },
        h('figure', {}, h('figcaption', {}, 'Worst case — waktu per pencarian (ns), sumbu n logaritmik'), h('div', { class: 'chart' }, timeCanvas)),
        h('figure', {}, h('figcaption', {}, 'Average case — waktu per pencarian (ns)'), h('div', { class: 'chart' }, avgCanvas)),
        h('figure', {}, h('figcaption', {}, 'Jumlah perbandingan (worst case) vs ⌊log₂ n⌋ + 1'), h('div', { class: 'chart' }, cmpCanvas)),
      ),
      h(
        'div',
        { class: 'kpis' },
        kpiSlow(slow.worst, 'worst case, rata-rata semua n'),
        kpiSlow(slow.average, 'average case'),
        kpiSlow(slow.best, 'best case'),
        kpi(`×${fmtDec(gWorst.timeFactor)}`, `waktu worst case saat n naik ×${fmtInt(Math.round(gWorst.nFactor))}`),
      ),
    ),

    // ---------- Baris 4: tabel + analisis ----------
    h(
      'div',
      { class: 'row cols-2' },
      section(
        '07',
        'Tabel running time (ns per pencarian)',
        h(
          'table',
          {},
          h(
            'thead',
            {},
            h('tr', {}, h('th', { rowspan: 2 }, 'n'), h('th', { colspan: 2 }, 'Worst case'), h('th', { colspan: 2 }, 'Average case'), h('th', { rowspan: 2 }, 'Perb.')),
            h('tr', {}, h('th', { class: 'i' }, 'Iteratif'), h('th', { class: 'r' }, 'Rekursif'), h('th', { class: 'i' }, 'Iteratif'), h('th', { class: 'r' }, 'Rekursif')),
          ),
          h(
            'tbody',
            {},
            TABLE_SIZES.map((n) =>
              h(
                'tr',
                {},
                h('td', {}, fmtInt(n)),
                h('td', { class: 'i' }, fmtDec(find(n, 'worst', 'iterative').nsPerSearch)),
                h('td', { class: 'r' }, fmtDec(find(n, 'worst', 'recursive').nsPerSearch)),
                h('td', { class: 'i' }, fmtDec(find(n, 'average', 'iterative').nsPerSearch)),
                h('td', { class: 'r' }, fmtDec(find(n, 'average', 'recursive').nsPerSearch)),
                h('td', {}, fmtNum(find(n, 'worst', 'iterative').comparisons)),
              ),
            ),
          ),
        ),
        h('p', { class: 'note' }, 'Perb. = jumlah perbandingan worst case, identik untuk kedua versi dan sama dengan ⌊log₂ n⌋ + 1.'),
      ),
      section(
        '08',
        'Analisis perbandingan',
        h(
          'ul',
          {},
          h(
            'li',
            {},
            h('strong', {}, 'Pertumbuhan logaritmik. '),
            `Saat n naik ×${fmtInt(Math.round(gWorst.nFactor))} (${fmtInt(gWorst.nFrom)} → ${fmtInt(gWorst.nTo)}), jumlah perbandingan worst case hanya naik dari ${fmtNum(gWorst.comparisonsFrom)} ke ${fmtNum(gWorst.comparisonsTo)} dan waktunya ×${fmtDec(gWorst.timeFactor)}. Kurva waktu mengikuti c·log₂ n, sesuai analisis teoretis.`,
          ),
          h(
            'li',
            {},
            h('strong', {}, 'Perbandingan identik. '),
            'Kedua versi selalu melakukan jumlah perbandingan yang sama karena membelah rentang dengan cara yang sama; kelas kompleksitasnya sama, Θ(log n).',
          ),
          h(
            'li',
            {},
            h('strong', {}, 'Konstanta berbeda. '),
            `Rekursif rata-rata ${slowdownPhrase(slow.worst)} pada worst case, ${slowdownPhrase(slow.average)} pada average case, dan ${slowdownPhrase(slow.best)} pada best case. Setiap pemanggilan fungsi menambah biaya membuat frame, menyalin parameter, dan kembali.`,
          ),
          h(
            'li',
            {},
            h('strong', {}, 'Best < average < worst. '),
            `Pada n = 88.234 (iteratif): ${fmtDec(find(88234, 'best', 'iterative').nsPerSearch)} ns, ${fmtDec(find(88234, 'average', 'iterative').nsPerSearch)} ns, dan ${fmtDec(find(88234, 'worst', 'iterative').nsPerSearch)} ns, sejalan dengan jumlah perbandingannya (1, ${fmtNum(find(88234, 'average', 'iterative').comparisons)}, dan 17).`,
          ),
          h('li', {}, h('strong', {}, 'Ruang. '), `Iteratif O(1); rekursif O(log n). Pada n = 88.234 pencarian gagal memakai 17 perbandingan dan 18 pemanggilan (termasuk basis lo > hi).`),
        ),
      ),
    ),

    // ---------- Baris 5: kesimpulan + referensi ----------
    h(
      'div',
      { class: 'row cols-2' },
      section(
        '09',
        'Kesimpulan',
        h(
          'p',
          {},
          'Binary search iteratif dan rekursif sama-sama berada di kelas Θ(log n) dan sangat efisien untuk mencari akun maupun relasi pada graf sosial yang terurut. Untuk kasus ini ',
          h('strong', {}, 'versi iteratif lebih tepat'),
          ': konstanta waktunya lebih kecil dan ruang tambahannya O(1). Versi rekursif lebih mudah dibaca karena langsung mencerminkan prinsip divide and conquer, tetapi membayar biaya pemanggilan fungsi dan ruang O(log n).',
        ),
      ),
      section(
        '10',
        'Referensi',
        h(
          'ol',
          { class: 'refs' },
          h('li', {}, 'J. McAuley dan J. Leskovec, "Learning to Discover Social Circles in Ego Networks," NIPS, 2012.'),
          h('li', {}, 'J. Leskovec dan A. Krevl, SNAP Datasets: Stanford Large Network Dataset Collection, snap.stanford.edu/data/ego-Facebook.html.'),
          h('li', {}, 'T. H. Cormen, C. E. Leiserson, R. L. Rivest, C. Stein, Introduction to Algorithms, 4th ed., MIT Press, 2022.'),
          h('li', {}, 'A. Levitin, Introduction to the Design and Analysis of Algorithms, 3rd ed., Pearson, 2012.'),
          h('li', {}, `Materi kuliah ${TEAM.course}, ${TEAM.semester}.`),
        ),
      ),
    ),

    h(
      'footer',
      { class: 'poster-foot' },
      h('span', {}, `Lingkungan uji: ${meta.cpu} · ${meta.cores} core · RAM ${meta.memoryGb} GB · Node.js ${meta.node} · ${meta.os}`),
      h('span', {}, TEAM.appUrl ? `Aplikasi: ${TEAM.appUrl}` : 'Aplikasi web: Beranda · Cari · Benchmark · Analisis'),
    ),
  ),
);

function kpiSlow(value, label) {
  const faster = value < 0;
  return kpi(`${fmtDec(Math.abs(value))}%`, `rekursif ${faster ? 'lebih cepat' : 'lebih lambat'} (${label})`);
}

function kpi(value, label) {
  return h('div', { class: 'kpi' }, h('strong', {}, value), h('span', {}, label));
}

// Grafik dibuat tanpa animasi agar langsung siap dicetak.
const chartOpts = { logX: true, fontSize: 9.5, animate: false };
renderTimeChart(timeCanvas, rows, { ...chartOpts, scenario: 'worst', showReference: true });
renderTimeChart(avgCanvas, rows, { ...chartOpts, scenario: 'average', showReference: false });
renderComparisonChart(cmpCanvas, rows, { ...chartOpts, scenario: 'worst' });
document.body.dataset.ready = 'true';
