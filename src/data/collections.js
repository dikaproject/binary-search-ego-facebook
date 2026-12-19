import { compareNumber, comparePair } from '../core/compare.js';

/** Pembanding akun berdasarkan jumlah teman saja (target berbentuk { degree }). */
const compareDegree = (a, b) => a.degree - b.degree;

/**
 * Membangun tiga koleksi terurut yang bisa dicari dengan binary search.
 * Setiap koleksi: { key, label, items, compare, makeAbsentAfter(last), size }.
 * `makeAbsentAfter(item)` membuat nilai di antara item dan elemen berikutnya (pasti tidak ada di data),
 * dipakai untuk membuat target skenario worst case.
 */
export function buildCollections({ users, edges }) {
  const ids = users.map((u) => u.id).sort(compareNumber);
  const degreeOf = new Map(users.map((u) => [u.id, u.degree]));

  const byDegreeItems = [...users].sort((a, b) => a.degree - b.degree || a.id - b.id);
  const edgeItems = [...edges].sort(comparePair);

  return {
    byId: {
      key: 'byId',
      label: 'Akun berdasarkan ID',
      items: ids,
      compare: compareNumber,
      makeAbsentAfter: (item) => item + 0.5,
      size: ids.length,
      degreeOf,
    },
    byDegree: {
      key: 'byDegree',
      label: 'Akun berdasarkan jumlah teman',
      items: byDegreeItems,
      compare: compareDegree,
      makeAbsentAfter: (item) => ({ degree: item.degree + 0.5 }),
      size: byDegreeItems.length,
    },
    edges: {
      key: 'edges',
      label: 'Relasi pertemanan',
      items: edgeItems,
      compare: comparePair,
      makeAbsentAfter: (item) => [item[0], item[1] + 0.5],
      size: edgeItems.length,
    },
  };
}

/**
 * Menormalkan pasangan akun menjadi [kecil, besar] sesuai urutan koleksi relasi.
 * @returns {[number, number] | null} null jika kedua akun sama.
 */
export function normalizePair(a, b) {
  if (a === b) return null;
  return a < b ? [a, b] : [b, a];
}

/**
 * Format JSON ringkas untuk dikirim ke browser:
 * users = [[id, degree], ...], edges = [u0, v0, u1, v1, ...].
 */
export function encodeDataset({ users, edges }, meta = {}) {
  return {
    meta: { nodes: users.length, edges: edges.length, ...meta },
    users: users.map((u) => [u.id, u.degree]),
    edges: edges.flat(),
  };
}

/** Kebalikan dari encodeDataset. */
export function decodeDataset(json) {
  const users = json.users.map(([id, degree]) => ({ id, degree }));
  const edges = [];
  for (let i = 0; i < json.edges.length; i += 2) edges.push([json.edges[i], json.edges[i + 1]]);
  return { meta: json.meta, users, edges };
}
