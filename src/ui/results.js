// Sumber hasil benchmark untuk halaman Benchmark & Analisis:
// hasil yang baru dijalankan di browser (jika ada), atau hasil tersimpan dari `npm run bench`.
import stored from '../../results/benchmark.json';

let lastRun = null;

export const storedResults = stored;

/** @param {{collectionKey:string, rows:Array, algorithms:string[], scenarios:string[], date:Date}} run */
export function setLastRun(run) {
  lastRun = run;
}

export function getLastRun() {
  return lastRun;
}

/** Hasil yang sedang aktif untuk ditampilkan. */
export function activeResults() {
  if (lastRun) return { ...lastRun, source: 'browser' };
  return {
    collectionKey: 'edges',
    rows: stored.results.edges,
    algorithms: ['iterative', 'recursive'],
    scenarios: ['best', 'average', 'worst'],
    source: 'node',
    date: new Date(stored.meta.date),
  };
}
