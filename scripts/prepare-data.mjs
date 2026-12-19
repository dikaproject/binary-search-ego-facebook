// Mengolah edge list SNAP ego-Facebook menjadi public/data/ego-facebook.json.
// Jalankan: npm run prepare-data
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseEdgeList } from '../src/data/parseEdgeList.js';
import { encodeDataset } from '../src/data/collections.js';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SOURCE_URL = 'https://snap.stanford.edu/data/facebook_combined.txt.gz';
const rawPath = resolve(root, 'data/raw/facebook_combined.txt.gz');
const outPath = resolve(root, 'public/data/ego-facebook.json');

if (!existsSync(rawPath)) {
  console.log(`Mengunduh ${SOURCE_URL} ...`);
  const response = await fetch(SOURCE_URL);
  if (!response.ok) throw new Error(`Unduhan gagal: ${response.status}`);
  mkdirSync(dirname(rawPath), { recursive: true });
  writeFileSync(rawPath, Buffer.from(await response.arrayBuffer()));
}

const text = gunzipSync(readFileSync(rawPath)).toString('utf8');
const parsed = parseEdgeList(text);
const json = encodeDataset(parsed, {
  source: 'Stanford SNAP — ego-Facebook (snap.stanford.edu/data/ego-Facebook.html)',
  citation: 'J. McAuley & J. Leskovec, "Learning to Discover Social Circles in Ego Networks", NIPS 2012',
  preparedAt: new Date().toISOString().slice(0, 10),
});

mkdirSync(dirname(outPath), { recursive: true });
writeFileSync(outPath, JSON.stringify(json));
console.log(`${json.meta.nodes} akun, ${json.meta.edges} relasi → ${outPath}`);
