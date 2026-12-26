// Builds a view-only copy of one plan for sharing (phones included) into ./share:
//   npm run share -- plan.json
// Put the share folder on any web host (or run `npm run share:serve` on the same Wi-Fi).
// Only the plan you name is included; nothing else from your machine, and never .env.
import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const planFile = resolve(process.argv[2] ?? 'plan.json');
if (!existsSync(planFile)) throw new Error(`plan file not found: ${planFile}`);

// Refuse a file that is not a plan before publishing anything.
const body = JSON.parse(readFileSync(planFile, 'utf8'));
if (!(body.format === 'walkmygarage-plan' || body.version === 1)) throw new Error('not a WalkMyGarage plan file');

const out = join(ROOT, 'share');
rmSync(out, { recursive: true, force: true });
execFileSync(process.execPath, [join(ROOT, 'node_modules', 'vite', 'bin', 'vite.js'), 'build', '--mode', 'share', '--base', './', '--outDir', out, '--emptyOutDir'], {
  cwd: ROOT,
  stdio: 'inherit',
});
copyFileSync(planFile, join(out, 'garage.json'));
// Hosts that serve a folder need no config; this keeps single-page hosts from hiding files.
writeFileSync(join(out, '.nojekyll'), '');
console.log(`\nShare folder ready: ${out}\nPlan: ${planFile}`);
