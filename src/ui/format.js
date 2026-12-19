// Format angka untuk tampilan hasil (tab Cari dan Benchmark).

/**
 * TODO: format waktu dalam nanodetik menjadi teks yang mudah dibaca.
 *
 * Aturan:
 *   - ns < 1.000            → "<angka> ns"
 *   - 1.000 ≤ ns < 1.000.000 → dibagi 1.000, satuan "µs"
 *   - ns ≥ 1.000.000        → dibagi 1.000.000, satuan "ms"
 *   - angka memakai format Indonesia dengan tepat 2 desimal (koma sebagai desimal),
 *     misalnya 1500 → "1,50 µs", 12.5 → "12,50 ns", 2500000 → "2,50 ms".
 *   Petunjuk: Intl.NumberFormat('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
 *
 * @param {number} ns
 * @returns {string}
 */
export function formatDuration(ns) {
  // Sementara: tanpa konversi satuan dan format Indonesia.
  return `${Number(ns).toFixed(2)} ns`;
}

/**
 * TODO: hitung seberapa lebih lambat (persen) rekursif dibanding iteratif.
 *
 * Rumus: (rekursif − iteratif) / iteratif × 100, dibulatkan 1 angka di belakang koma.
 *   - iteratif 100, rekursif 150 → 50
 *   - iteratif 200, rekursif 150 → -25   (negatif = rekursif lebih cepat)
 *   - jika iteratif ≤ 0 atau salah satu nilai bukan angka → kembalikan null
 *
 * @param {number} iterativeNs waktu iteratif
 * @param {number} recursiveNs waktu rekursif
 * @returns {number | null}
 */
export function percentSlower(iterativeNs, recursiveNs) {
    if (
        typeof iterativeNs !== "number" ||
        typeof recursiveNs !== "number" ||
        !Number.isFinite(iterativeNs) ||
        !Number.isFinite(recursiveNs) ||
        iterativeNs <= 0
    ) {
        return null;
    }

    const percentage = ((recursiveNs - iterativeNs) / iterativeNs) * 100;

    return Math.round(percentage * 10) / 10;
}
