import { describe, it, expect } from 'vitest';
import {
  binarySearchIterative,
  binarySearchRecursive,
  lowerBoundIterative,
  lowerBoundRecursive,
  upperBoundIterative,
  upperBoundRecursive,
  traceSearch,
} from '../src/core/binarySearch.js';
import { compareNumber, comparePair, createCountingCompare } from '../src/core/compare.js';

// PRNG kecil khusus test agar hasil acak bisa diulang.
function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function sortedUnique(rand, length) {
  const set = new Set();
  while (set.size < length) set.add(Math.floor(rand() * length * 4));
  return [...set].sort((a, b) => a - b);
}

const linearIndexOf = (arr, t) => arr.indexOf(t);
const linearLower = (arr, t) => {
  const i = arr.findIndex((x) => x >= t);
  return i === -1 ? arr.length : i;
};
const linearUpper = (arr, t) => {
  const i = arr.findIndex((x) => x > t);
  return i === -1 ? arr.length : i;
};

describe('binary search — kebenaran', () => {
  it('iteratif == rekursif == pencarian linear pada 2.000 array acak', () => {
    const rand = rng(1);
    for (let trial = 0; trial < 2000; trial++) {
      const arr = sortedUnique(rand, Math.floor(rand() * 301));
      const target = rand() < 0.5 && arr.length ? arr[Math.floor(rand() * arr.length)] : Math.floor(rand() * 1300) - 50;
      const expected = linearIndexOf(arr, target);
      expect(binarySearchIterative(arr, target, compareNumber)).toBe(expected);
      expect(binarySearchRecursive(arr, target, compareNumber)).toBe(expected);
    }
  });

  it('kasus tepi: array kosong, satu elemen, target di ujung', () => {
    for (const search of [binarySearchIterative, binarySearchRecursive]) {
      expect(search([], 3, compareNumber)).toBe(-1);
      expect(search([5], 5, compareNumber)).toBe(0);
      expect(search([5], 4, compareNumber)).toBe(-1);
      expect(search([1, 3, 5, 7], 1, compareNumber)).toBe(0);
      expect(search([1, 3, 5, 7], 7, compareNumber)).toBe(3);
    }
  });

  it('lower/upper bound iteratif == rekursif == linear pada array berduplikat', () => {
    const rand = rng(2);
    for (let trial = 0; trial < 2000; trial++) {
      const len = Math.floor(rand() * 200);
      const arr = Array.from({ length: len }, () => Math.floor(rand() * 30)).sort((a, b) => a - b);
      const target = Math.floor(rand() * 34) - 2;
      expect(lowerBoundIterative(arr, target, compareNumber)).toBe(linearLower(arr, target));
      expect(lowerBoundRecursive(arr, target, compareNumber)).toBe(linearLower(arr, target));
      expect(upperBoundIterative(arr, target, compareNumber)).toBe(linearUpper(arr, target));
      expect(upperBoundRecursive(arr, target, compareNumber)).toBe(linearUpper(arr, target));
    }
  });

  it('nilai yang tidak ada → lower bound sama dengan upper bound', () => {
    const arr = [1, 1, 2, 4, 4, 4, 9];
    expect(lowerBoundIterative(arr, 3, compareNumber)).toBe(upperBoundIterative(arr, 3, compareNumber));
    expect(lowerBoundRecursive(arr, 3, compareNumber)).toBe(upperBoundRecursive(arr, 3, compareNumber));
    expect(upperBoundIterative(arr, 4, compareNumber) - lowerBoundIterative(arr, 4, compareNumber)).toBe(3);
  });
});

describe('binary search — jumlah perbandingan', () => {
  for (const [name, search] of [
    ['iteratif', binarySearchIterative],
    ['rekursif', binarySearchRecursive],
  ]) {
    it(`${name}: best case (target di mid pertama) = 1 perbandingan`, () => {
      for (let n = 1; n <= 1000; n++) {
        const arr = Array.from({ length: n }, (_, i) => i * 2);
        const counter = createCountingCompare(compareNumber);
        search(arr, arr[(n - 1) >> 1], counter.compare);
        expect(counter.count).toBe(1);
      }
    });

    it(`${name}: worst case (target > elemen terakhir) = ⌊log2 n⌋ + 1 perbandingan`, () => {
      for (let n = 1; n <= 1000; n++) {
        const arr = Array.from({ length: n }, (_, i) => i * 2);
        const counter = createCountingCompare(compareNumber);
        search(arr, arr[n - 1] + 1, counter.compare);
        expect(counter.count).toBe(Math.floor(Math.log2(n)) + 1);
      }
    });
  }

  it('createCountingCompare.reset() mengembalikan hitungan ke 0', () => {
    const counter = createCountingCompare(compareNumber);
    counter.compare(1, 2);
    counter.compare(2, 1);
    expect(counter.count).toBe(2);
    counter.reset();
    expect(counter.count).toBe(0);
  });
});

describe('comparePair', () => {
  it('membandingkan pasangan secara leksikografis', () => {
    expect(comparePair([1, 5], [2, 0])).toBeLessThan(0);
    expect(comparePair([1, 5], [1, 6])).toBeLessThan(0);
    expect(comparePair([3, 4], [3, 4])).toBe(0);
    expect(comparePair([3, 9], [3, 4])).toBeGreaterThan(0);
  });
});

describe('traceSearch', () => {
  it('indeks sama dengan versi biasa dan jumlah langkah = jumlah perbandingan', () => {
    const rand = rng(3);
    for (let trial = 0; trial < 300; trial++) {
      const arr = sortedUnique(rand, 1 + Math.floor(rand() * 200));
      const target = rand() < 0.5 ? arr[Math.floor(rand() * arr.length)] : -1;
      for (const mode of ['iterative', 'recursive']) {
        const counter = createCountingCompare(compareNumber);
        const plain = mode === 'iterative' ? binarySearchIterative : binarySearchRecursive;
        const expectedIndex = plain(arr, target, counter.compare);
        const trace = traceSearch(arr, target, compareNumber, mode);
        expect(trace.index).toBe(expectedIndex);
        expect(trace.steps.length).toBe(counter.count);
      }
    }
  });

  it('rekursif mencatat kedalaman pemanggilan yang naik 1 per langkah', () => {
    const arr = [1, 2, 3, 4, 5, 6, 7];
    const trace = traceSearch(arr, 7, compareNumber, 'recursive');
    expect(trace.steps.map((s) => s.depth)).toEqual([1, 2, 3]);
    expect(traceSearch(arr, 7, compareNumber, 'iterative').steps.every((s) => s.depth === 1)).toBe(true);
  });
});
