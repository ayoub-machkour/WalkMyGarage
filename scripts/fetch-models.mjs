// Downloads the realistic furniture models (CC0, Poly Haven) and optimises them into
// public/models/<type>.glb. Run with `npm run models` (all) or `npm run models -- sofa plant`
// (only those types); the results are committed, so the app itself never fetches anything
// from outside.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

/** Catalog type -> Poly Haven asset id. Keep in sync with src/view3d/realistic/registry.ts (the camera model faces -z there, see its turn flag). */
const MODELS = {
  chair: 'dining_chair_02',
  'bistro-chair': 'gallinera_chair',
  stool: 'bar_chair_round_01',
  armchair: 'ArmChair_01',
  sofa: 'sofa_02',
  'table-round': 'round_wooden_table_01',
  'table-square': 'wooden_table_02',
  plant: 'potted_plant_02',
  'pendant-lamp': 'modern_ceiling_lamp_01',
  cctv: 'security_camera_01',
  'glass-cabinet': 'vintage_cabinet_01',
  sideboard: 'modern_wooden_cabinet',
};

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'public', 'models');
const CLI = join(ROOT, 'node_modules', '@gltf-transform', 'cli', 'bin', 'cli.js');
const API = 'https://api.polyhaven.com';
const HEADERS = { 'User-Agent': 'walkmygarage-model-fetch' };

async function getJson(url) {
  const res = await fetch(url, { headers: HEADERS });
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
  return res.json();
}

async function download(url, path, md5) {
  if (!url.startsWith('https://dl.polyhaven.org/')) throw new Error(`unexpected download host: ${url}`);
  const res = await fetch(url, { headers: HEADERS });
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
  const bytes = Buffer.from(await res.arrayBuffer());
  if (md5 && createHash('md5').update(bytes).digest('hex') !== md5) throw new Error(`${url}: checksum mismatch`);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, bytes);
}

/** Resolve a relative file name from the API inside `dir`, refusing anything that escapes it. */
function inside(dir, name) {
  const path = resolve(dir, name);
  if (!path.startsWith(dir + sep)) throw new Error(`unsafe path in asset listing: ${name}`);
  return path;
}

async function fetchModel(type, id, work) {
  const files = await getJson(`${API}/files/${encodeURIComponent(id)}`);
  const gltf = files?.gltf?.['1k']?.gltf;
  if (!gltf) throw new Error(`${id}: no 1k glTF`);
  const dir = join(work, id);
  mkdirSync(dir, { recursive: true });
  const main = inside(dir, `${id}.gltf`);
  await download(gltf.url, main, gltf.md5);
  for (const [name, file] of Object.entries(gltf.include ?? {})) await download(file.url, inside(dir, name), file.md5);

  const out = join(OUT, `${type}.glb`);
  // No Draco/Meshopt: their decoders would need extra downloads or a looser content policy.
  execFileSync(
    process.execPath,
    [CLI, 'optimize', main, out, '--compress', 'false', '--texture-compress', 'webp', '--texture-size', '1024', '--simplify', 'true', '--simplify-ratio', '0.5', '--simplify-error', '0.0005'],
    { stdio: ['ignore', 'ignore', 'inherit'] },
  );
  return statSync(out).size;
}

async function credit(type, id) {
  const info = await getJson(`${API}/info/${encodeURIComponent(id)}`);
  return { type, id, name: info.name ?? id, authors: Object.keys(info.authors ?? {}) };
}

async function main() {
  mkdirSync(OUT, { recursive: true });
  const wanted = process.argv.slice(2);
  const unknown = wanted.filter((t) => !Object.hasOwn(MODELS, t));
  if (unknown.length) throw new Error(`unknown types: ${unknown.join(', ')}`);
  const work = mkdtempSync(join(tmpdir(), 'walkmygarage-models-'));
  try {
    for (const [type, id] of Object.entries(MODELS)) {
      if (wanted.length && !wanted.includes(type)) continue;
      const size = await fetchModel(type, id, work);
      console.log(`${type.padEnd(14)} ${id.padEnd(26)} ${(size / 1e6).toFixed(2)} MB`);
    }
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
  const done = [];
  for (const [type, id] of Object.entries(MODELS)) done.push(await credit(type, id));
  const lines = [
    '# 3D model credits',
    '',
    'All models are from [Poly Haven](https://polyhaven.com) under the CC0 licence',
    '(public domain). Credit is not required, but given gladly.',
    '',
    '| File | Model | Authors |',
    '| --- | --- | --- |',
    ...done.map((m) => `| ${m.type}.glb | [${m.name}](https://polyhaven.com/a/${m.id}) | ${m.authors.join(', ')} |`),
    '',
  ];
  writeFileSync(join(OUT, 'CREDITS.md'), lines.join('\n'));
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
