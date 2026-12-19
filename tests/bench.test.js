import { describe, it, expect } from 'vitest';
import { mulberry32 } from '../src/bench/random.js';
import { makeTargets } from '../src/bench/scenarios.js';
import { median, fitLogCurve, meanSlowdown, growth, slowdownPhrase } from '../src/bench/stats.js';
import { runBenchmark, toCsv } from '../src/bench/runBenchmark.js';
import { compareNumber, createCountingCompare } from '../src/core/compare.js';
import { binarySearchIterative } from '../src/core/binarySearch.js';

const items = Array.from({ length: 50 }, (_, i) => i * 2);
const absentAfter = (item) => item + 0.5;

describe('mulberry32', () => {
  it('seed sama menghasilkan deret sama, nilai di [0, 1)', () => {
    const a = mulberry32(7);
    const b = mulberry32(7);
    for (let i = 0; i < 100; i++) {
      const x = a();
      expect(x).toBe(b());
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThan(1);
    }
  });
});

describe('makeTargets', () => {
  it('best: semua target adalah elemen di mid pertama', () => {
    const t = makeTargets(items, 'best', 20, mulberry32(1), absentAfter);
    expect(t).toHaveLength(20);
    expect(t.every((x) => x === items[(items.length - 1) >> 1])).toBe(true);
  });

  it('worst: semua target tidak ada di data dan butuh ⌊log2 n⌋ + 1 perbandingan', () => {
    const t = makeTargets(items, 'worst', 200, mulberry32(1), absentAfter, compareNumber);
    expect(t.every((x) => !items.includes(x))).toBe(true);
    for (const x of t) {
      const counter = createCountingCompare(compareNumber);
      binarySearchIterative(items, x, counter.compare);
      expect(counter.count).toBe(Math.floor(Math.log2(items.length)) + 1);
    }
  });

  it('worst: target tersebar (bukan satu nilai yang sama) agar akses memori sebanding average', () => {
    const t = makeTargets(items, 'worst', 200, mulberry32(1), absentAfter, compareNumber);
    expect(new Set(t).size).toBeGreaterThan(5);
  });

  it('average: semua target ada di data dan bisa diulang dengan seed yang sama', () => {
    const t1 = makeTargets(items, 'average', 200, mulberry32(9), absentAfter);
    const t2 = makeTargets(items, 'average', 200, mulberry32(9), absentAfter);
    expect(t1.every((x) => items.includes(x))).toBe(true);
    expect(t1).toEqual(t2);
  });

  it('skenario tak dikenal ditolak', () => {
    expect(() => makeTargets(items, 'random', 5, mulberry32(1), absentAfter)).toThrow();
  });
});

describe('stats', () => {
  it('median ganjil dan genap', () => {
    expect(median([3, 1, 2])).toBe(2);
    expect(median([4, 1, 3, 2])).toBe(2.5);
  });

  it('fitLogCurve menemukan c untuk y = c·log2(n)', () => {
    const points = [2, 8, 64, 1024].map((n) => ({ n, y: 5 * Math.log2(n) }));
    expect(fitLogCurve(points)).toBeCloseTo(5, 6);
  });
});

describe('ringkasan hasil', () => {
  const rows = [
    { n: 10, scenario: 'worst', algorithm: 'iterative', nsPerSearch: 100, comparisons: 4 },
    { n: 10, scenario: 'worst', algorithm: 'recursive', nsPerSearch: 150, comparisons: 4 },
    { n: 1000, scenario: 'worst', algorithm: 'iterative', nsPerSearch: 200, comparisons: 10 },
    { n: 1000, scenario: 'worst', algorithm: 'recursive', nsPerSearch: 260, comparisons: 10 },
    { n: 10, scenario: 'best', algorithm: 'iterative', nsPerSearch: 20, comparisons: 1 },
    { n: 10, scenario: 'best', algorithm: 'recursive', nsPerSearch: 30, comparisons: 1 },
  ];

  it('meanSlowdown = rata-rata persen rekursif lebih lambat per n (1 desimal)', () => {
    expect(meanSlowdown(rows, 'worst')).toBe(40); // (50% + 30%) / 2
    expect(meanSlowdown(rows, 'best')).toBe(50);
    expect(meanSlowdown(rows, 'average')).toBeNull();
  });

  it('slowdownPhrase menyesuaikan kata dengan tanda selisih', () => {
    expect(slowdownPhrase(63.2)).toBe('63,20% lebih lambat');
    expect(slowdownPhrase(-2.1)).toBe('2,10% lebih cepat');
    expect(slowdownPhrase(0)).toBe('sama cepat');
    expect(slowdownPhrase(null)).toBe('—');
  });

  it('growth membandingkan n terkecil (> 1) dan terbesar', () => {
    expect(growth(rows, 'worst', 'iterative')).toEqual({ nFrom: 10, nTo: 1000, nFactor: 100, timeFactor: 2, comparisonsFrom: 4, comparisonsTo: 10 });
  });
});

describe('runBenchmark', () => {
  // Timer palsu: naik 1 ms setiap dipanggil, sehingga hasil deterministik.
  const fakeNow = () => {
    let t = 0;
    return () => (t += 1);
  };
  const collection = { items, compare: compareNumber, makeAbsentAfter: absentAfter };

  it('menghasilkan satu baris per (n, skenario, algoritma) dengan jumlah perbandingan yang benar', () => {
    const rows = runBenchmark({ collection, sizes: [1, 10], now: fakeNow(), minBatchMs: 1, rounds: 3, poolSize: 16 });
    expect(rows).toHaveLength(2 * 3 * 2);
    const find = (n, scenario, algorithm) => rows.find((r) => r.n === n && r.scenario === scenario && r.algorithm === algorithm);
    for (const algorithm of ['iterative', 'recursive']) {
      expect(find(10, 'best', algorithm).comparisons).toBe(1);
      expect(find(10, 'worst', algorithm).comparisons).toBe(4);
      const avg = find(10, 'average', algorithm).comparisons;
      expect(avg).toBeGreaterThanOrEqual(1);
      expect(avg).toBeLessThanOrEqual(4);
      expect(find(10, 'best', algorithm).nsPerSearch).toBeGreaterThan(0);
    }
  });

  it('melaporkan progres dan berhenti ketika dibatalkan', () => {
    const progress = [];
    let calls = 0;
    const rows = runBenchmark({
      collection,
      sizes: [1, 10, 20],
      now: fakeNow(),
      minBatchMs: 1,
      rounds: 1,
      poolSize: 4,
      onProgress: (p) => progress.push(p),
      shouldCancel: () => ++calls > 2,
    });
    expect(rows.length).toBeLessThan(3 * 3 * 2);
    expect(progress.length).toBeGreaterThan(0);
    expect(progress[0].total).toBe(9);
  });

  it('toCsv menulis header dan satu baris per hasil', () => {
    const csv = toCsv([{ n: 10, scenario: 'best', algorithm: 'iterative', nsPerSearch: 12.5, comparisons: 1 }]);
    expect(csv.trim().split('\n')).toEqual(['n,scenario,algorithm,ns_per_search,comparisons', '10,best,iterative,12.5,1']);
  });
});
