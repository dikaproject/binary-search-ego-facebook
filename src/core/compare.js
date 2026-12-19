/**
 * Fungsi pembanding: mengembalikan bilangan negatif jika a < b, 0 jika sama, positif jika a > b.
 * Semua algoritma pencarian menerima pembanding agar satu implementasi bisa dipakai
 * untuk ID akun (angka), relasi pertemanan (pasangan), maupun jumlah teman (objek).
 */

/** Membandingkan dua angka. */
export function compareNumber(a, b) {
  return a - b;
}

/** Membandingkan dua pasangan [u, v] secara leksikografis: u dulu, lalu v. */
export function comparePair(a, b) {
  return a[0] - b[0] || a[1] - b[1];
}

/**
 * Membungkus pembanding agar setiap pemanggilannya dihitung.
 * Dipakai untuk mengukur jumlah perbandingan (operasi dasar binary search).
 */
export function createCountingCompare(compare) {
  let count = 0;
  return {
    compare(a, b) {
      count++;
      return compare(a, b);
    },
    get count() {
      return count;
    },
    reset() {
      count = 0;
    },
  };
}
