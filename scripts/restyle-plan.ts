/**
 * One-off edit of the owner's plan.json: a proper U-shaped staircase (flight, landing,
 * flight), a lounge behind the toilets on a raised base, and cameras turned to match the
 * corrected 3D model.   npx tsx scripts/restyle-plan.ts [plan.json]
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { addItem, addItems, createItem, deleteItem, updateItem } from '../src/model/items';
import { parsePlan, serializePlan } from '../src/model/serialize';
import { setItemSurface } from '../src/model/surfaces';
import { deleteWall } from '../src/model/walls';
import type { Item, Plan } from '../src/model/types';

const TURN = Math.PI;
const norm = (r: number) => ((r % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);

function make(type: string, x: number, y: number, o: Partial<Item> = {}): Item {
  return { ...createItem(type, { x, y }), ...o };
}

/** Stairs are 3.0 m in total: 9 steps up, a landing at 1.5 m, 9 steps more, turning south. */
export function rebuildStairs(source: Plan): Plan {
  let plan = source;
  for (const item of Object.values(plan.items)) if (item.type === 'stairs') plan = deleteItem(plan, item.id);
  // The wall closing the stair well to the south would cut the second flight.
  const closing = Object.values(plan.walls).find((w) => {
    const a = plan.nodes[w.a]!;
    const b = plan.nodes[w.b]!;
    return Math.abs(a.y - 8.9) < 0.1 && Math.abs(b.y - 8.9) < 0.1 && Math.min(a.x, b.x) > 4.2 && Math.max(a.x, b.x) > 5.4;
  });
  if (closing) plan = deleteWall(plan, closing.id);

  const first = make('stairs', 3.2, 7.04, { rotation: Math.PI / 2, width: 0.9, depth: 2.4, height: 1.5, steps: 9 });
  const landing = make('block', 4.94, 7.07, { width: 1.07, depth: 0.96, height: 1.5 });
  const second = make('stairs', 4.94, 8.6, { rotation: Math.PI, width: 1.07, depth: 2.1, height: 1.5, elevation: 1.5, steps: 9 });
  plan = addItems(plan, [first, landing, second]);
  return setItemSurface(plan, landing.id, { material: 'stone', color: null });
}

/** Lounge in the room behind the toilets (x 1.5 to 5.3, y 3.7 to 6.4): a base with seating on top. */
export function addLounge(source: Plan): Plan {
  let plan = source;
  const base = make('platform', 3.45, 5.05, { width: 3.5, depth: 2.55, height: 0.15 });
  plan = addItem(plan, base);
  plan = setItemSurface(plan, base.id, { material: 'oak', color: null });
  const coffee = make('table-square', 3.0, 5.15, { width: 0.9, depth: 0.6, height: 0.4 });
  const parts: Item[] = [
    make('rug', 3.0, 5.1, { width: 2.2, depth: 1.5 }),
    make('sofa', 2.9, 4.2, { width: 2.0 }),
    make('armchair', 4.55, 5.1, { rotation: Math.PI / 2 }),
    make('armchair', 1.95, 5.5, { rotation: (3 * Math.PI) / 2 }),
    coffee,
    make('plant', 1.95, 3.95),
    make('plant', 4.95, 6.05),
    make('pendant-lamp', 3.0, 5.15),
    make('tv', 3.4, 6.4, { rotation: Math.PI, elevation: 1.2 }),
  ];
  return addItems(plan, parts);
}

export function turnCameras(source: Plan): Plan {
  let plan = source;
  for (const item of Object.values(plan.items)) {
    if (item.type === 'cctv') plan = updateItem(plan, item.id, { rotation: norm(item.rotation + TURN) });
  }
  return plan;
}

if (process.argv[1]?.endsWith('restyle-plan.ts')) {
  const file = process.argv[2] ?? 'plan.json';
  const plan = turnCameras(addLounge(rebuildStairs(parsePlan(readFileSync(file, 'utf8')))));
  writeFileSync(file, serializePlan(plan));
  console.log(`${file}: ${Object.keys(plan.items).length} items`);
}
