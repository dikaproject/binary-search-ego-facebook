import { binarySearchIterative } from '../core/binarySearch.js';
import { createCountingCompare } from '../core/compare.js';

/** Skenario pengujian beserta label tampilannya. */
export const SCENARIOS = {
  best: 'Best case',
  average: 'Average case',
  worst: 'Worst case',
};

/**
 * Membuat daftar target pencarian untuk satu skenario.
 * - best    : elemen di indeks (n-1) >> 1 → ditemukan pada perbandingan pertama.
 * - worst   : nilai yang tidak ada di data dan butuh perbandingan maksimum (⌊log₂ n⌋ + 1).
 *             Dipilih acak dari semua "celah" antar elemen yang mencapai kedalaman maksimum,
 *             sehingga akses memorinya tersebar seperti average (bukan satu target yang sama terus).
 * - average : elemen acak yang ada di data (PRNG ber-seed agar bisa diulang).
 */
export function makeTargets(items, scenario, count, rng, makeAbsentAfter, compare) {
  const n = items.length;
  switch (scenario) {
    case 'best':
      return new Array(count).fill(items[(n - 1) >> 1]);
    case 'worst': {
      const deepest = deepestGaps(items, makeAbsentAfter, compare);
      return Array.from({ length: count }, () => deepest[Math.floor(rng() * deepest.length)]);
    }
    case 'average':
      return Array.from({ length: count }, () => items[Math.floor(rng() * n)]);
    default:
      throw new Error(`Skenario tidak dikenal: ${scenario}`);
  }
}

/** Semua nilai celah (tidak ada di data) yang membuat binary search melakukan perbandingan terbanyak. */
function deepestGaps(items, makeAbsentAfter, compare) {
  const counter = createCountingCompare(compare);
  let max = 0;
  let deepest = [];
  for (const item of items) {
    const gap = makeAbsentAfter(item);
    counter.reset();
    binarySearchIterative(items, gap, counter.compare);
    if (counter.count > max) {
      max = counter.count;
      deepest = [gap];
    } else if (counter.count === max) {
      deepest.push(gap);
    }
  }
  return deepest;
}
