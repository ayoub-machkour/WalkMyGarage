/**
 * Writes a designed copy of the owner's plan (colour scheme, U sofa, counter machines), never
 * touching the original and never changing the structure or the position of existing objects.
 *
 *   npx tsx scripts/design-plan.ts [in.json] [out.json]      (defaults: plan.json, plan-designed.json)
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { designPlan } from '../src/design/designPlan';
import { parsePlan, serializePlan } from '../src/model/serialize';

function main() {
  const [input = 'plan.json', output = 'plan-designed.json'] = process.argv.slice(2);
  if (input === output) throw new Error('Refusing to overwrite the source plan: pick a different output file.');
  const source = parsePlan(readFileSync(input, 'utf8'));
  const result = designPlan(source);
  for (const key of ['nodes', 'openings'] as const) {
    if (JSON.stringify(result[key]) !== JSON.stringify(source[key])) throw new Error(`${key} changed: the structure must stay untouched`);
  }
  // Walls keep their geometry: only their finishes differ.
  const geometry = (p: typeof source) => Object.values(p.walls).map((w) => [w.id, w.a, w.b, w.thickness, w.height, w.elevation ?? 0]);
  if (JSON.stringify(geometry(result)) !== JSON.stringify(geometry(source))) throw new Error('walls changed: only finishes may differ');
  writeFileSync(output, serializePlan(result));
  console.log(`${output}: ${Object.keys(result.items).length - Object.keys(source.items).length} objects added`);
}

if (process.argv[1]?.endsWith('design-plan.ts')) main();
