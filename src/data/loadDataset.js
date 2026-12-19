import { decodeDataset } from './collections.js';

/** Memuat dataset ego-Facebook yang sudah diolah oleh scripts/prepare-data.mjs. */
export async function loadDataset(url = `${import.meta.env.BASE_URL}data/ego-facebook.json`) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Gagal memuat dataset (${response.status})`);
  return decodeDataset(await response.json());
}
