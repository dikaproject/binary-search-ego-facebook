// Menjalankan benchmark di Node dan menyimpan hasil ke results/ (dipakai poster dan halaman Analisis).
// Jalankan: npm run bench
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { cpus, platform, release, totalmem } from 'node:os';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildCollections, decodeDataset } from '../src/data/collections.js';
import { DEFAULT_SIZES, runBenchmark, toCsv, getSink } from '../src/bench/runBenchmark.js';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dataset = decodeDataset(JSON.parse(readFileSync(resolve(root, 'public/data/ego-facebook.json'), 'utf8')));
const collections = buildCollections(dataset);

const ROUNDS = 7;
const SEED = 2026;
const now = () => Number(process.hrtime.bigint()) / 1e6;

const results = {};
for (const key of ['edges', 'byId']) {
  const collection = collections[key];
  const sizes = [...new Set(DEFAULT_SIZES.map((n) => Math.min(n, collection.size)))];
  console.log(`\n${collection.label} (${collection.size} data)`);
  results[key] = runBenchmark({
    collection,
    sizes,
    rounds: ROUNDS,
    seed: SEED,
    now,
    onProgress: ({ done, total, n, scenario }) => console.log(`  [${done}/${total}] n=${n} ${scenario}`),
  });
}

const cpu = cpus()[0]?.model.trim() ?? 'unknown';
const output = {
  meta: {
    date: new Date().toISOString(),
    node: process.version,
    cpu,
    cores: cpus().length,
    memoryGb: Math.round(totalmem() / 1024 ** 3),
    os: `${platform()} ${release()}`,
    rounds: ROUNDS,
    seed: SEED,
    poolSize: 1024,
    dataset: dataset.meta,
  },
  results,
};

mkdirSync(resolve(root, 'results'), { recursive: true });
writeFileSync(resolve(root, 'results/benchmark.json'), JSON.stringify(output, null, 2));
writeFileSync(resolve(root, 'results/benchmark-edges.csv'), toCsv(results.edges));
writeFileSync(resolve(root, 'results/benchmark-byId.csv'), toCsv(results.byId));
console.log(`\nSelesai. Hasil di results/ (checksum ${getSink() % 1000}).`);
