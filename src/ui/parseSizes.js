// Validasi masukan pengguna (tanpa DOM, sehingga bisa diuji).

const THOUSANDS = /^\d{1,3}(\.\d{3})+$/; // contoh: 88.234 atau 1.000.000
const INTEGER = /^\d+$/;

/** Mengubah token teks menjadi bilangan bulat ≥ 0, atau null jika bukan bilangan bulat. */
function toInteger(token) {
  const text = String(token).trim();
  if (INTEGER.test(text)) return Number(text);
  if (THOUSANDS.test(text)) return Number(text.replaceAll('.', ''));
  return null;
}

/**
 * Membersihkan daftar ukuran input.
 * @param {string | number[]} input contoh "1, 10, 100" atau [1, 10, 100]
 * @param {number} max ukuran koleksi data
 * @returns {{ sizes: number[], warnings: string[] }} sizes unik dan terurut naik di rentang 1..max
 */
export function parseSizes(input, max) {
  const tokens = Array.isArray(input) ? input : String(input).split(/[\s,;]+/).filter(Boolean);
  const sizes = new Set();
  const warnings = [];

  for (const token of tokens) {
    const value = toInteger(token);
    if (value === null) warnings.push(`"${token}" bukan bilangan bulat positif`);
    else if (value < 1) warnings.push(`Ukuran ${value} diabaikan (minimal 1)`);
    else if (value > max) warnings.push(`Ukuran ${value.toLocaleString('id-ID')} melebihi jumlah data (${max.toLocaleString('id-ID')})`);
    else if (sizes.has(value)) warnings.push(`Ukuran ${value.toLocaleString('id-ID')} sudah ada`);
    else sizes.add(value);
  }

  return { sizes: [...sizes].sort((a, b) => a - b), warnings };
}

/**
 * Validasi satu angka kueri (ID akun / jumlah teman).
 * @returns {{ value: number } | { error: string }}
 */
export function parseQueryNumber(text) {
  const trimmed = String(text ?? '').trim();
  if (trimmed === '') return { error: 'Isi dulu angkanya.' };
  if (!INTEGER.test(trimmed)) return { error: 'Masukkan bilangan bulat 0 atau lebih (tanpa huruf, minus, atau koma).' };
  return { value: Number(trimmed) };
}
