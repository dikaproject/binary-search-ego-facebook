# Binary Search Iteratif vs Rekursif — Graf Sosial Facebook

Tugas Besar **Analisis Kompleksitas Algoritma** · Semester Ganjil 2026/2027 · Kelompok **S1IF-13-06** · Topik 160

Aplikasi web untuk mencari data akun dan relasi pertemanan pada dataset
[Stanford SNAP ego-Facebook](https://snap.stanford.edu/data/ego-Facebook.html) (4.039 akun, 88.234 relasi)
menggunakan **Binary Search iteratif dan rekursif**, lalu membandingkan running time keduanya.

| Anggota | NIM |
|---------|-----|
| Dwi Sasmita Agus Anggraini | 109082500026 |
| Adib Hanan Kautsar | 109082500182 |
| Rasya Dika Pratama | 109082500006 |

## Fitur

1. **Antarmuka utama** — Beranda berisi studi kasus dan statistik dataset.
2. **Pilih algoritma** — Iteratif, Rekursif, atau Keduanya (tab Cari dan Benchmark).
3. **Tentukan input size** — daftar ukuran n bisa ditambah/dihapus (1 sampai 88.234).
4. **Tabel** perbandingan running time iteratif vs rekursif (bisa diunduh CSV).
5. **Grafik** running time dan jumlah perbandingan, skenario best / average / worst (bisa diunduh PNG).

Tambahan: visualisasi langkah binary search (lo, mid, hi, kedalaman rekursi), pencarian akun berdasarkan
jumlah teman (lower/upper bound), halaman analisis kompleksitas, dan poster siap kumpul.

## Menjalankan

Butuh Node.js 20 atau lebih baru.

```bash
npm install
npm run dev        # buka http://localhost:5173
```

| Perintah | Fungsi |
|----------|--------|
| `npm run dev` | Server pengembangan |
| `npm test` | Menjalankan semua test (Vitest) |
| `npm run prepare-data` | Mengunduh dan mengolah dataset SNAP → `public/data/ego-facebook.json` |
| `npm run bench` | Benchmark di Node.js → `results/benchmark.json` + CSV (dipakai poster) |
| `npm run build` | Build statis ke `dist/` |
| `npm run preview` | Melihat hasil build |

Poster: jalankan `npm run dev` lalu buka `http://localhost:5173/poster/`. Cetak ke PDF dari browser
(ukuran A3, margin none, centang "background graphics"). Hasil jadi ada di `poster/export/`.
NIM diisi di `poster/members.js`.

## Deploy

Hasil `npm run build` (folder `dist/`) adalah situs statis. Buka lewat server (`npm run preview` atau hosting),
bukan dengan dobel-klik `index.html`, karena browser memblokir module script dan `fetch` di `file://`.

- **Netlify Drop**: seret folder `dist/` ke https://app.netlify.com/drop.
- **GitHub Pages**: push isi `dist/` ke branch `gh-pages`, atau pakai GitHub Actions untuk Vite.

## Struktur

```
src/
├─ core/        binarySearch.js (iteratif, rekursif, lower/upper bound, trace), compare.js
├─ data/        parseEdgeList.js, collections.js, sampling.js, loadDataset.js
├─ bench/       runBenchmark.js, scenarios.js, stats.js, random.js, worker.js
├─ ui/          pages/ (home, search, benchmark, analysis), charts.js, format.js, dom.js, ...
└─ styles/      tokens.css, base.css, components.css, pages.css
scripts/        prepare-data.mjs, bench.mjs
poster/         poster A3 (HTML) + export/ (PDF, PNG)
results/        hasil benchmark Node.js
tests/          test Vitest
```

`core/`, `data/`, dan `bench/` tidak menyentuh DOM, jadi dipakai bersama oleh aplikasi, Web Worker,
skrip Node, dan test.

## Metode benchmark

- Input size n diambil berjarak rata dari data terurut (tetap terurut, mewakili seluruh rentang).
- Skenario: **best** = target di indeks tengah pertama, **worst** = target tidak ada (lebih besar dari elemen
  terakhir), **average** = target acak yang ada (PRNG ber-seed agar bisa diulang).
- Setiap (n, skenario): 1.024 target, jumlah ulangan dikalibrasi sampai satu batch ≥ 5 ms,
  median dari 7 ronde, urutan iteratif/rekursif diselang-seling.

## Referensi

1. J. McAuley dan J. Leskovec, "Learning to Discover Social Circles in Ego Networks," NIPS, 2012.
2. J. Leskovec dan A. Krevl, SNAP Datasets: Stanford Large Network Dataset Collection.
3. T. H. Cormen dkk., *Introduction to Algorithms*, 4th ed., MIT Press, 2022.
4. A. Levitin, *Introduction to the Design and Analysis of Algorithms*, 3rd ed., Pearson, 2012.
