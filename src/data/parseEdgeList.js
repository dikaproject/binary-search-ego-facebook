/**
 * Membaca edge list SNAP (satu relasi "u v" per baris) menjadi daftar akun dan relasi.
 * Graf ego-Facebook tidak berarah, jadi jumlah teman (degree) = padanan "jumlah follower".
 *
 * @param {string} text isi file facebook_combined.txt
 * @returns {{ users: Array<{id:number, degree:number}>, edges: Array<[number, number]> }}
 *   users terurut berdasarkan ID; edges dinormalisasi (u < v) dan tanpa duplikat.
 */
export function parseEdgeList(text) {
  const degree = new Map();
  const seen = new Set();
  const edges = [];

  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (line === '' || line.startsWith('#')) continue;

    const [a, b] = line.split(/\s+/).map(Number);
    if (!Number.isInteger(a) || !Number.isInteger(b) || a === b) continue;

    const u = Math.min(a, b);
    const v = Math.max(a, b);
    const key = `${u} ${v}`;
    if (seen.has(key)) continue;
    seen.add(key);

    edges.push([u, v]);
    degree.set(u, (degree.get(u) ?? 0) + 1);
    degree.set(v, (degree.get(v) ?? 0) + 1);
  }

  const users = [...degree.entries()]
    .map(([id, d]) => ({ id, degree: d }))
    .sort((x, y) => x.id - y.id);

  return { users, edges };
}
