/**
 * Mengambil n elemen berjarak rata dari array terurut (indeks floor(i * N / n)).
 * Hasilnya tetap terurut dan mewakili seluruh rentang data, sehingga bisa dipakai
 * sebagai masukan berukuran n untuk binary search.
 * n dibatasi ke rentang 1..N.
 */
export function sampleEvenly(items, n) {
  const total = items.length;
  const size = Math.max(1, Math.min(Math.floor(n), total));
  if (size === total) return items.slice();

  const result = new Array(size);
  for (let i = 0; i < size; i++) result[i] = items[Math.floor((i * total) / size)];
  return result;
}
