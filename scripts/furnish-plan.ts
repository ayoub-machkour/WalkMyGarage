/**
 * Furnishes the owner's drawn garage (plan.json) as a café, without touching the original:
 * reads the plan, writes plan-furnished.json next to it.
 *
 *   npx tsx scripts/furnish-plan.ts [in.json] [out.json]
 *
 * Layout (plan y runs down, the back of the garage is north, the façade is south):
 *  - back wall: kitchen line and the service counter that replace the two trial blocks
 *  - hall: table sets, wall TVs, AC units, ceiling-corner cameras
 *  - façade: shutters become glass shop fronts (rolled up), middle bay as glass doors,
 *    on a dark stone base
 *  - patio south of the façade: four round tables with bistro chairs, a tree and a TV
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { furnishArea, rectangleArea, tableSet } from '../src/geometry/furnish';
import { addItem, addItems, createItem, deleteItem } from '../src/model/items';
import { deleteOpening, updateOpening } from '../src/model/openings';
import { parsePlan, serializePlan } from '../src/model/serialize';
import { setItemSurface } from '../src/model/surfaces';
import type { Item, Plan } from '../src/model/types';

const E = Math.PI / 2;
const S = 0;
const N = Math.PI;
const W = E;
const EAST = 3 * E;

interface Put {
  type: string;
  x: number;
  y: number;
  rot?: number;
  elev?: number;
  w?: number;
  d?: number;
  h?: number;
}

function put(plan: Plan, p: Put): Plan {
  const item: Item = {
    ...createItem(p.type, { x: p.x, y: p.y }),
    rotation: p.rot ?? S,
    ...(p.elev !== undefined ? { elevation: p.elev } : {}),
    ...(p.w ? { width: p.w } : {}),
    ...(p.d ? { depth: p.d } : {}),
    ...(p.h ? { height: p.h } : {}),
  };
  return addItem(plan, item);
}

export function furnishDesign(source: Plan): Plan {
  let plan = source;

  // The two trial blocks were a first try at the counter and kitchen: replace them.
  for (const item of Object.values(plan.items)) if (item.type === 'block') plan = deleteItem(plan, item.id);
  // One of the two doors drawn at the same spot on the north wall is a duplicate.
  const northDoors = Object.values(plan.openings).filter((o) => o.kind === 'door' && o.wallId === 'w_e4b74ngcf');
  if (northDoors.length > 1) plan = deleteOpening(plan, northDoors[1]!.id);

  // Façade: glass shop fronts, shutters rolled up. Middle bay (the entrance) gets glass doors.
  const bays = Object.values(plan.openings)
    .filter((o) => o.kind === 'shutter')
    .sort((a, b) => a.offset - b.offset);
  bays.forEach((bay, i) => {
    plan = updateOpening(plan, bay.id, { closed: false, infill: i === 1 ? 'door' : 'glass' });
  });

  // Dark stone base under the glass of the two side bays.
  const facade = plan.walls['w_e4enbrq0i']!;
  const a = plan.nodes[facade.a]!;
  for (const [i, bay] of bays.entries()) {
    if (i === 1) continue;
    const base = createItem('block', { x: a.x - bay.offset, y: a.y });
    const id = base.id;
    plan = addItem(plan, { ...base, width: bay.width, depth: facade.thickness + 0.08, height: 0.5, locked: false });
    plan = setItemSurface(plan, id, { material: 'marble', color: '#2f2f33' });
  }

  // Back wall kitchen line (front faces south), clear of the back door at x 4.1 to 5.0.
  const kitchen: Put[] = [
    { type: 'fridge', x: 2.3, y: 0.63 },
    { type: 'sink', x: 3.3, y: 0.58 },
    { type: 'back-bar', x: 6.5, y: 0.51 },
    { type: 'glass-washer', x: 8.1, y: 0.58 },
    { type: 'drinks-fridge', x: 8.9, y: 0.61 },
  ];
  // Service counter facing the hall, with the machine and till on the barista side.
  const service: Put[] = [
    { type: 'cafe-counter', x: 6.6, y: 2.7 },
    { type: 'espresso-machine', x: 5.9, y: 2.6, rot: N },
    { type: 'pos', x: 7.4, y: 2.7, rot: N },
    { type: 'pastry-vitrine', x: 8.9, y: 2.7 },
    { type: 'stool', x: 6.0, y: 3.45 },
    { type: 'stool', x: 6.9, y: 3.45 },
    { type: 'stool', x: 7.8, y: 3.45 },
    { type: 'pendant-lamp', x: 6.0, y: 2.7 },
    { type: 'pendant-lamp', x: 6.8, y: 2.7 },
    { type: 'pendant-lamp', x: 7.6, y: 2.7 },
  ];
  for (const p of [...kitchen, ...service]) plan = put(plan, p);

  // Tech: wall TVs, AC units and cameras (rotation 0 faces south, a quarter turn faces west).
  const tech: Put[] = [
    { type: 'tv', x: 9.53, y: 5.6, rot: W },
    { type: 'tv', x: 9.53, y: 10.0, rot: W },
    { type: 'tv', x: 5.69, y: 7.75, rot: EAST },
    { type: 'ac-unit', x: 9.5, y: 3.9, rot: W },
    { type: 'ac-unit', x: 9.5, y: 8.0, rot: W },
    { type: 'ac-unit', x: 9.5, y: 11.8, rot: W },
    { type: 'ac-unit', x: 2.4, y: 15.9, rot: N },
    { type: 'ac-unit', x: 8.0, y: 15.9, rot: N },
    { type: 'cctv', x: 9.4, y: 0.5, rot: Math.PI / 4 },
    { type: 'cctv', x: 1.95, y: 0.5, rot: -Math.PI / 4 },
    { type: 'cctv', x: 9.4, y: 12.3, rot: (3 * Math.PI) / 4 },
    { type: 'cctv', x: 5.05, y: 15.7, rot: N },
    { type: 'cctv', x: 5.05, y: 16.55, rot: S, elev: 2.6 },
  ];
  for (const p of tech) plan = put(plan, p);

  // Hall seating: east strip, the pocket west of the column, and the front zone behind the glass.
  const zones: [number, number, number, number, 'square-4' | 'square-2' | 'bistro-2'][] = [
    [5.8, 4.4, 9.5, 12.6, 'square-4'],
    [1.9, 3.7, 5.2, 6.2, 'square-2'],
    [1.6, 9.3, 5.4, 12.6, 'square-4'],
    [1.2, 13.3, 3.7, 15.9, 'bistro-2'],
    [6.7, 13.3, 9.5, 15.9, 'bistro-2'],
  ];
  for (const [x1, y1, x2, y2, style] of zones) {
    plan = addItems(plan, furnishArea(plan, rectangleArea({ x: x1, y: y1 }, { x: x2, y: y2 }), { style, count: null, aisle: 0.9 }));
  }

  // Patio south of the façade: four round tables with four bistro chairs, a tree and a TV.
  for (const x of [2.0, 4.2, 6.4, 8.6]) plan = addItems(plan, tableSet('round-4', { x, y: 18.0 }));
  plan = put(plan, { type: 'tree', x: 0.9, y: 17.6 });
  plan = put(plan, { type: 'plant', x: 9.5, y: 17.4 });
  plan = put(plan, { type: 'plant', x: 9.5, y: 19.0 });
  plan = put(plan, { type: 'tv-stand', x: 5.3, y: 19.6, rot: N });
  return plan;
}

if (process.argv[1]?.endsWith('furnish-plan.ts')) {
  const [input = 'plan.json', output = 'plan-furnished.json'] = process.argv.slice(2);
  const plan = furnishDesign(parsePlan(readFileSync(input, 'utf8')));
  writeFileSync(output, serializePlan({ ...plan, name: `${plan.name} (furnished)` }));
  console.log(`${output}: ${Object.keys(plan.items).length} items`);
}

