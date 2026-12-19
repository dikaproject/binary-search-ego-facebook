/** Median dari sekumpulan angka (lebih tahan terhadap gangguan sesaat daripada rata-rata). */
export function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = sorted.length >> 1;
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

/** Baris hasil untuk satu skenario, dikelompokkan per n: Map<n, {iterative, recursive}>. */
function pairByN(rows, scenario) {
  const byN = new Map();
  for (const r of rows) {
    if (r.scenario !== scenario) continue;
    if (!byN.has(r.n)) byN.set(r.n, {});
    byN.get(r.n)[r.algorithm] = r;
  }
  return byN;
}

/**
 * Rata-rata persen rekursif lebih lambat dari iteratif untuk satu skenario,
 * dihitung per ukuran n lalu dirata-rata (1 desimal). null jika data tidak lengkap.
 */
export function meanSlowdown(rows, scenario) {
  const ratios = [];
  for (const { iterative, recursive } of pairByN(rows, scenario).values()) {
    if (iterative && recursive && iterative.nsPerSearch > 0) ratios.push(recursive.nsPerSearch / iterative.nsPerSearch - 1);
  }
  if (!ratios.length) return null;
  return Math.round((ratios.reduce((a, b) => a + b, 0) / ratios.length) * 1000) / 10;
}

const pctFormat = new Intl.NumberFormat('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** Kalimat selisih yang mengikuti tandanya: 63.2 → "63,20% lebih lambat", -2.1 → "2,10% lebih cepat". */
export function slowdownPhrase(value) {
  if (value === null || value === undefined || Number.isNaN(value)) return '—';
  if (value === 0) return 'sama cepat';
  return `${pctFormat.format(Math.abs(value))}% ${value > 0 ? 'lebih lambat' : 'lebih cepat'}`;
}

/**
 * Pertumbuhan dari n terkecil (> 1) ke n terbesar untuk satu skenario dan algoritma:
 * berapa kali n membesar dibanding berapa kali waktu dan jumlah perbandingan membesar.
 */
export function growth(rows, scenario, algorithm) {
  const list = rows.filter((r) => r.scenario === scenario && r.algorithm === algorithm && r.n > 1).sort((a, b) => a.n - b.n);
  if (list.length < 2) return null;
  const from = list[0];
  const to = list.at(-1);
  return {
    nFrom: from.n,
    nTo: to.n,
    nFactor: Math.round((to.n / from.n) * 10) / 10,
    timeFactor: Math.round((to.nsPerSearch / from.nsPerSearch) * 10) / 10,
    comparisonsFrom: from.comparisons,
    comparisonsTo: to.comparisons,
  };
}

/**
 * Mencocokkan y ≈ c · log2(n) dengan kuadrat terkecil (least squares) tanpa intersep.
 * c = Σ(y · log2 n) / Σ(log2 n)². Titik dengan n ≤ 1 (log2 n = 0) diabaikan.
 * @param {Array<{n:number, y:number}>} points
 */
export function fitLogCurve(points) {
  let num = 0;
  let den = 0;
  for (const { n, y } of points) {
    const x = Math.log2(n);
    if (x <= 0) continue;
    num += y * x;
    den += x * x;
  }
  return den === 0 ? 0 : num / den;
}
