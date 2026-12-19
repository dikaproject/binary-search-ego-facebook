// Web Worker: menjalankan benchmark di thread terpisah agar tampilan tidak macet.
import { decodeDataset, buildCollections } from '../data/collections.js';
import { runBenchmark } from './runBenchmark.js';

let collectionsPromise = null;

async function getCollections(datasetUrl) {
  collectionsPromise ??= fetch(datasetUrl)
    .then((res) => {
      if (!res.ok) throw new Error(`Gagal memuat dataset (${res.status})`);
      return res.json();
    })
    .then((json) => buildCollections(decodeDataset(json)));
  return collectionsPromise;
}

self.onmessage = async ({ data }) => {
  try {
    const collections = await getCollections(data.datasetUrl);
    const rows = runBenchmark({
      collection: collections[data.collectionKey],
      sizes: data.sizes,
      scenarios: data.scenarios,
      algorithms: data.algorithms,
      rounds: data.rounds,
      // Timer browser lebih kasar dari Node, jadi batch dibuat lebih panjang agar galatnya kecil.
      minBatchMs: 25,
      now: () => performance.now(),
      onProgress: (progress) => self.postMessage({ type: 'progress', ...progress }),
    });
    self.postMessage({ type: 'done', rows });
  } catch (error) {
    self.postMessage({ type: 'error', message: error.message });
  }
};
