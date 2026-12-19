import { describe, it, expect } from 'vitest';
import { parseEdgeList } from '../src/data/parseEdgeList.js';
import { buildCollections, normalizePair, decodeDataset, encodeDataset } from '../src/data/collections.js';
import { sampleEvenly } from '../src/data/sampling.js';
import { binarySearchIterative, lowerBoundIterative, upperBoundIterative } from '../src/core/binarySearch.js';

const SAMPLE = '0 1\n0 2\n1 2\n# komentar\n\n2 1\n3 0\n';

describe('parseEdgeList', () => {
  it('menghitung jumlah teman, membuang komentar, baris kosong, dan relasi kembar', () => {
    const { users, edges } = parseEdgeList(SAMPLE);
    expect(users).toEqual([
      { id: 0, degree: 3 },
      { id: 1, degree: 2 },
      { id: 2, degree: 2 },
      { id: 3, degree: 1 },
    ]);
    expect(edges).toEqual([
      [0, 1],
      [0, 2],
      [1, 2],
      [0, 3],
    ]);
  });
});

describe('buildCollections', () => {
  const collections = buildCollections(parseEdgeList(SAMPLE));

  it('byId berisi ID terurut dan peta jumlah teman', () => {
    expect(collections.byId.items).toEqual([0, 1, 2, 3]);
    expect(collections.byId.degreeOf.get(0)).toBe(3);
    expect(collections.byId.size).toBe(4);
  });

  it('byDegree terurut berdasarkan jumlah teman lalu ID, dan bisa dicari dengan lower/upper bound', () => {
    const { items, compare } = collections.byDegree;
    expect(items.map((u) => u.id)).toEqual([3, 1, 2, 0]);
    expect(lowerBoundIterative(items, { degree: 2 }, compare)).toBe(1);
    expect(upperBoundIterative(items, { degree: 2 }, compare)).toBe(3);
  });

  it('edges terurut leksikografis dan bisa dicari dengan binary search', () => {
    const { items, compare } = collections.edges;
    expect(items).toEqual([
      [0, 1],
      [0, 2],
      [0, 3],
      [1, 2],
    ]);
    expect(binarySearchIterative(items, [0, 3], compare)).toBe(2);
    expect(binarySearchIterative(items, [1, 3], compare)).toBe(-1);
  });

  it('makeAbsentAfter menghasilkan nilai di antara elemen dan elemen berikutnya (tidak ada di data)', () => {
    for (const key of ['byId', 'edges']) {
      const c = collections[key];
      for (let i = 0; i < c.items.length; i++) {
        const gap = c.makeAbsentAfter(c.items[i]);
        expect(c.compare(gap, c.items[i])).toBeGreaterThan(0);
        if (i + 1 < c.items.length) expect(c.compare(gap, c.items[i + 1])).toBeLessThan(0);
        expect(binarySearchIterative(c.items, gap, c.compare)).toBe(-1);
      }
    }
  });
});

describe('normalizePair', () => {
  it('mengurutkan pasangan dan menolak pasangan dengan akun yang sama', () => {
    expect(normalizePair(5, 3)).toEqual([3, 5]);
    expect(normalizePair(3, 5)).toEqual([3, 5]);
    expect(normalizePair(4, 4)).toBeNull();
  });
});

describe('encode/decodeDataset', () => {
  it('format JSON ringkas bisa dikembalikan utuh', () => {
    const parsed = parseEdgeList(SAMPLE);
    const decoded = decodeDataset(JSON.parse(JSON.stringify(encodeDataset(parsed, { source: 'x' }))));
    expect(decoded.users).toEqual(parsed.users);
    expect(decoded.edges).toEqual(parsed.edges);
    expect(decoded.meta.nodes).toBe(4);
    expect(decoded.meta.edges).toBe(4);
  });
});

describe('sampleEvenly', () => {
  const items = Array.from({ length: 100 }, (_, i) => i * 3);

  it('mengambil n elemen berjarak rata, tetap terurut, dimulai dari elemen pertama', () => {
    const s = sampleEvenly(items, 10);
    expect(s).toHaveLength(10);
    expect(s[0]).toBe(0);
    expect(s).toEqual([...s].sort((a, b) => a - b));
    expect(new Set(s).size).toBe(10);
  });

  it('membatasi n ke rentang 1..N', () => {
    expect(sampleEvenly(items, 500)).toHaveLength(100);
    expect(sampleEvenly(items, 0)).toHaveLength(1);
    expect(sampleEvenly(items, 100)).toEqual(items);
  });
});
