import { ALGORITHMS } from '../core/binarySearch.js';
import { createCountingCompare } from '../core/compare.js';
import { sampleEvenly } from '../data/sampling.js';
import { mulberry32 } from './random.js';
import { makeTargets } from './scenarios.js';
import { median } from './stats.js';

export const DEFAULT_SIZES = [1, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000, 50000, 88234];
const MAX_REPS = 1 << 16;

// Hasil pencarian dikumpulkan ke sini agar mesin JavaScript tidak menghapus pemanggilan yang "tidak terpakai".
let sink = 0;

/** Menjalankan semua target `reps` kali dan mengembalikan lama waktunya (ms). */
function timeBatch(search, items, targets, compare, reps, now) {
  const start = now();
  for (let r = 0; r < reps; r++) {
    for (let i = 0; i < targets.length; i++) sink += search(items, targets[i], compare);
  }
  return now() - start;
}

/** Rata-rata jumlah perbandingan per pencarian. */
function averageComparisons(search, items, targets, compare) {
  const counter = createCountingCompare(compare);
  for (const target of targets) search(items, target, counter.compare);
  return counter.count / targets.length;
}

/**
 * Mengukur running time binary search iteratif vs rekursif.
 *
 * Untuk setiap ukuran n dan skenario:
 *  1. ambil n elemen berjarak rata dari koleksi (tetap terurut),
 *  2. buat `poolSize` target sesuai skenario,
 *  3. pemanasan, lalu kalibrasi jumlah ulangan agar satu batch ≥ minBatchMs (timer cukup presisi),
 *  4. ukur `rounds` ronde dengan urutan algoritma diselang-seling, ambil median waktu per pencarian.
 *
 * @param {object} options
 * @param {{items:any[], compare:Function, makeAbsentAfter:Function}} options.collection
 * @param {number[]} options.sizes
 * @param {() => number} options.now timer dalam milidetik
 * @returns {Array<{n:number, scenario:string, algorithm:string, nsPerSearch:number, comparisons:number}>}
 */
export function runBenchmark({
  collection,
  sizes,
  scenarios = ['best', 'average', 'worst'],
  algorithms = ['iterative', 'recursive'],
  rounds = 7,
  minBatchMs = 5,
  poolSize = 1024,
  seed = 2026,
  now,
  onProgress,
  shouldCancel,
}) {
  const { items: allItems, compare, makeAbsentAfter } = collection;
  const rows = [];
  const total = sizes.length * scenarios.length;
  let done = 0;

  for (const n of sizes) {
    const items = sampleEvenly(allItems, n);

    for (const scenario of scenarios) {
      if (shouldCancel?.()) return rows;

      const targets = makeTargets(items, scenario, poolSize, mulberry32(seed + n), makeAbsentAfter, compare);
      const searches = algorithms.map((name) => ALGORITHMS[name]);

      // Pemanasan + kalibrasi: gandakan jumlah ulangan sampai satu batch berjalan cukup lama.
      let reps = 1;
      for (;;) {
        const elapsed = Math.max(...searches.map((s) => timeBatch(s, items, targets, compare, reps, now)));
        if (elapsed >= minBatchMs || reps >= MAX_REPS) break;
        reps *= 2;
      }

      const samples = algorithms.map(() => []);
      const forward = [...algorithms.keys()];
      const backward = [...forward].reverse();
      for (let round = 0; round < rounds; round++) {
        const order = round % 2 === 0 ? forward : backward;
        for (const a of order) {
          const elapsedMs = timeBatch(searches[a], items, targets, compare, reps, now);
          samples[a].push((elapsedMs * 1e6) / (reps * targets.length));
        }
      }

      algorithms.forEach((algorithm, a) => {
        rows.push({
          n: items.length,
          scenario,
          algorithm,
          nsPerSearch: Number(median(samples[a]).toFixed(2)),
          comparisons: Number(averageComparisons(searches[a], items, targets, compare).toFixed(2)),
        });
      });

      done++;
      onProgress?.({ done, total, n, scenario });
    }
  }
  return rows;
}

/** Mengubah hasil benchmark menjadi CSV. */
export function toCsv(rows) {
  const header = 'n,scenario,algorithm,ns_per_search,comparisons';
  const lines = rows.map((r) => [r.n, r.scenario, r.algorithm, r.nsPerSearch, r.comparisons].join(','));
  return [header, ...lines].join('\n') + '\n';
}

/** Dipakai agar `sink` dianggap terpakai. */
export const getSink = () => sink;
