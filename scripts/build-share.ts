// Builds a view-only copy of one plan for sharing (phones included) into ./share:
//   npm run share -- plan.json
// Put the share folder on any web host (or run `npm run share:serve` on the same Wi-Fi).
// Only the plan you name is included, rebuilt from the fields the viewer needs: it is
// validated, unknown fields are dropped, and the underlay (an embedded photo or scan) is
// removed. Nothing else from your machine goes in, and never .env.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parsePlan, serializePlan } from '../src/model/serialize';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const planFile = resolve(process.argv[2]?.startsWith('--') ? 'plan.json' : (process.argv[2] ?? 'plan.json'));
if (!existsSync(planFile)) throw new Error(`plan file not found: ${planFile}`);

// parsePlan rejects a file that is not a valid plan before anything is published.
// Optional `--name "Title"` replaces the plan's name (shown on the shared page); the file itself is not touched.
const nameAt = process.argv.indexOf('--name');
const name = nameAt > 0 ? process.argv[nameAt + 1]?.trim() : undefined;
const plan = { ...parsePlan(readFileSync(planFile, 'utf8')), underlay: null, ...(name ? { name } : {}) };

const out = join(ROOT, 'share');
rmSync(out, { recursive: true, force: true });
execFileSync(process.execPath, [join(ROOT, 'node_modules', 'vite', 'bin', 'vite.js'), 'build', '--mode', 'share', '--base', './', '--outDir', out, '--emptyOutDir'], {
  cwd: ROOT,
  stdio: 'inherit',
});
writeFileSync(join(out, 'garage.json'), serializePlan(plan));
// Hosts that serve a folder need no config; this keeps single-page hosts from hiding files.
writeFileSync(join(out, '.nojekyll'), '');
console.log(`\nShare folder ready: ${out}\nPlan: ${planFile} (underlay removed)`);
