// Downloads realistic models from Sketchfab (CC Attribution) and optimises them into
// public/models/<type>.glb, like fetch-models.mjs does for Poly Haven. Needs a free
// Sketchfab account: put its API token in .env as SKETCHFAB_TOKEN=... (.env is git-ignored,
// the token is never committed). Run `npm run models:sketchfab` (all) or
// `npm run models:sketchfab -- toilet tv` (only those types). The results are committed,
// so the app itself never fetches anything from outside.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { getBounds, metalRough, prune } from '@gltf-transform/functions';

/**
 * Catalog type -> Sketchfab model uid, or { uid, keep, maxMetalness, cull }: drop parts farther than `cull` units from the origin; keep only the mesh
 * node of that name (for a file holding several objects); strip unused attributes (lean); cap the metalness of a finish
 * that renders near black without a studio environment. Keep in sync with src/view3d/realistic/registry.ts.
 */
const MODELS = {
  toilet: '132a8ee2af3a40d39d270fbed3d3666c',
  tv: 'c91f9ac4de274b5aad362e0f19c3f16b',
  'espresso-machine': 'bab05bc7805d4b0dbc2cdcbb48441956',
  'pastry-vitrine': '99c1599a256a4c31b71b32acfc7947e0',
  washbasin: 'a278d63585494921906ab3500c421ff7',
  urinal: { uid: '13548e42613847deba1b395dd4976cb2', keep: 'Object_6' },
  fridge: { uid: '2071bda681b642218b6829b82e4fd93b', maxMetalness: 0.35 },
  'kitchen-sink-counter': '02e3dc8586684dc5805ab8d9cbea3fff',
  'sink-compact': '2a3837fa6b124e769b8440af339ae393',
  'modern-sofa': 'ac92f6e97eaa43c4ad6cb8f7c65ac43f',
  'person-waiter': { uid: '43c6dbb1b88841209bfaca29250987ae', lean: true },
  'person-barista': { uid: '12d7dff445a9407089c10dce246e3307', lean: true },
  'person-dishwasher': { uid: 'eacf6509531b43dbbd9ac14d12da22f7', lean: true },
  'guest-blue': { uid: '1a288ddc598d4607852712f37e4f6749', lean: true },
  'guest-talking': { uid: 'a6dc6dd5dfb049f1a130022973d0346c', lean: true },
  'guest-man': { uid: 'd8ca320050c6494581c34292356a280b', lean: true },
  'pendant-lamp': { uid: '0792ffb987fa4d739de75ce73193284e', lean: true, cull: 1000 },
  'cash-register': '119e19154a6e40429c47449b7b1e2717',
  // Free Standard licence (commercial use in derivative works), accepted by the owner for this one model.
  'drinks-fridge': { uid: '9d4dad961ed94923b452028ed85e2c9a', lean: true, allowLicence: 'Free Standard' },
  'neon-sign': { uid: 'a25b1a4b6cc04c51b276e2f919e0dcca', lean: true },
  blender: { uid: '017fdf401abd42758064c32ab2fea708', lean: true },
  'security-camera': { uid: '03aa77b6c6864f3e93fc3deecbd79309', lean: true },
  'olive-tree': { uid: '6328df8a0f214143a880a72b86db2ab4', lean: true },
  'palm-planter': { uid: '03de314c913c433ab4edf16c8345b528', lean: true },
};

const sourceOf = (entry) => (typeof entry === 'string' ? { uid: entry } : entry);

/** Keep only the named mesh node (and what it uses), and cap metalness, as asked. */
async function adjust(path, { keep, maxMetalness, lean }) {
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
  const doc = await io.read(path);
  if (keep) {
    const meshNodes = doc.getRoot().listNodes().filter((n) => n.getMesh());
    if (!meshNodes.some((n) => n.getName() === keep)) throw new Error(`${path}: no mesh node named ${keep}`);
    for (const node of meshNodes) if (node.getName() !== keep) node.dispose();
    await doc.transform(prune());
  }
  if (lean) {
    // Characters often carry tangents and several unused UV sets that only add megabytes.
    const wanted = new Set(['POSITION', 'NORMAL', 'TEXCOORD_0']);
    for (const mesh of doc.getRoot().listMeshes()) {
      for (const prim of mesh.listPrimitives()) {
        // Skinned characters need their joints and weights; tangents and extra UV sets go.
        for (const semantic of prim.listSemantics()) {
          if (!wanted.has(semantic) && !/^(JOINTS|WEIGHTS)_/.test(semantic)) prim.setAttribute(semantic, null);
        }
      }
    }
    // Older exports use the specular-glossiness material, which three.js no longer reads.
    await doc.transform(metalRough(), prune());
  }
  if (maxMetalness !== undefined) {
    for (const m of doc.getRoot().listMaterials()) m.setMetallicFactor(Math.min(m.getMetallicFactor(), maxMetalness));
  }
  await io.write(path, doc);
}

/** Drop mesh nodes whose centre is farther than `cull` from the origin (stray parts stretch the fitted size). */
async function cullFar(path, cull) {
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
  const doc = await io.read(path);
  for (const node of doc.getRoot().listNodes().filter((n) => n.getMesh())) {
    const { min, max } = getBounds(node);
    if (Math.hypot(...min.map((v, i) => (v + max[i]) / 2)) > cull) node.dispose();
  }
  await doc.transform(prune());
  await io.write(path, doc);
}

/** Only licences that allow use in a business, with credit at most. */
const ALLOWED_LICENCES = new Set(['CC Attribution', 'CC0 Public Domain']);
const DOWNLOAD_HOST = 'sketchfab-prod-media.s3.amazonaws.com';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'public', 'models');
const CLI = join(ROOT, 'node_modules', '@gltf-transform', 'cli', 'bin', 'cli.js');
const API = 'https://api.sketchfab.com/v3';

function token() {
  const env = join(ROOT, '.env');
  if (!process.env.SKETCHFAB_TOKEN && existsSync(env)) process.loadEnvFile(env);
  const value = process.env.SKETCHFAB_TOKEN;
  if (!value) throw new Error('SKETCHFAB_TOKEN missing: add it to .env (Sketchfab, Settings, Password & API)');
  return value;
}

async function getJson(url, headers) {
  const res = await fetch(url, { headers });
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
  return res.json();
}

async function fetchModel(type, { uid, allowLicence, ...options }, work, headers) {
  const info = await getJson(`${API}/models/${uid}`, headers);
  const licence = info.license?.label ?? '';
  if (!ALLOWED_LICENCES.has(licence) && licence !== allowLicence) throw new Error(`${uid}: licence "${licence}" not allowed`);
  const { glb } = await getJson(`${API}/models/${uid}/download`, headers);
  if (!glb?.url) throw new Error(`${uid}: no glb download`);
  // The signed download link is not sent the token; check where it points first.
  if (new URL(glb.url).host !== DOWNLOAD_HOST) throw new Error(`${uid}: unexpected download host`);
  const res = await fetch(glb.url);
  if (!res.ok) throw new Error(`${uid}: download HTTP ${res.status}`);
  const raw = join(work, `${uid}.glb`);
  writeFileSync(raw, Buffer.from(await res.arrayBuffer()));
  if (Object.keys(options).length) await adjust(raw, options);

  const out = join(OUT, `${type}.glb`);
  // Same settings as fetch-models.mjs: no Draco/Meshopt (the content policy forbids wasm decoders).
  execFileSync(
    process.execPath,
    [CLI, 'optimize', raw, out, '--compress', 'false', '--texture-compress', 'webp', '--texture-size', '1024', '--simplify', 'true', '--simplify-ratio', '0.5', '--simplify-error', '0.0005'],
    { stdio: ['ignore', 'ignore', 'inherit'] },
  );
  if (options.cull) await cullFar(out, options.cull);
  return { type, uid, name: info.name, author: info.user?.displayName || info.user?.username, licence, size: statSync(out).size };
}

async function main() {
  const headers = { Authorization: `Token ${token()}`, 'User-Agent': 'walkmygarage-model-fetch' };
  const wanted = process.argv.slice(2);
  const unknown = wanted.filter((t) => !Object.hasOwn(MODELS, t));
  if (unknown.length) throw new Error(`unknown types: ${unknown.join(', ')}`);
  mkdirSync(OUT, { recursive: true });
  const work = mkdtempSync(join(tmpdir(), 'walkmygarage-sketchfab-'));
  const done = [];
  try {
    for (const [type, entry] of Object.entries(MODELS)) {
      if (wanted.length && !wanted.includes(type)) continue;
      const m = await fetchModel(type, sourceOf(entry), work, headers);
      done.push(m);
      console.log(`${type.padEnd(18)} ${m.name.slice(0, 34).padEnd(36)} ${(m.size / 1e6).toFixed(2)} MB`);
    }
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
  // Credits for every model, not only those fetched now (the licence requires them).
  const credits = [];
  for (const [type, entry] of Object.entries(MODELS)) {
    const { uid } = sourceOf(entry);
    const info = done.find((m) => m.uid === uid) ?? (await getJson(`${API}/models/${uid}`, headers));
    const author = info.author ?? (info.user?.displayName || info.user?.username);
    credits.push(`| ${type}.glb | [${info.name}](https://sketchfab.com/3d-models/${uid}) | ${author} | ${info.licence ?? info.license?.label} |`);
  }
  const lines = [
    '# Sketchfab model credits',
    '',
    'These models are from [Sketchfab](https://sketchfab.com) under the',
    '[Creative Commons Attribution 4.0](https://creativecommons.org/licenses/by/4.0/) licence,',
    'except where the table says otherwise (Free Standard: commercial use in derivative works).',
    'They were optimised (smaller textures, simplified meshes) for this app.',
    '',
    '| File | Model | Author | Licence |',
    '| --- | --- | --- | --- |',
    ...credits,
    '',
  ];
  writeFileSync(join(OUT, 'CREDITS-SKETCHFAB.md'), lines.join('\n'));
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
