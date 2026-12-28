/**
 * Adds people and lighting to a copy of the owner's plan, never touching the original
 * and never changing the structure (nodes, walls, openings stay byte for byte the same):
 * only objects are added or moved.
 *
 *   npx tsx scripts/staff-plan.ts [in.json] [out.json]      (defaults: plan.json, plan-staffed.json)
 *
 *  - guests (three real 3D men) seated on some of the chairs, armchairs and the sofa
 *  - a kitchen hand at the kitchen sink, a barista behind the counter, a waiter beside a table
 *  - lighting: pendants over the counter and lounge, spots over the table groups, the kitchen
 *    and the toilets, wall lights along the side walls, and a coffered illuminated ceiling
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { addItem, createItem, updateItem } from '../src/model/items';
import { parsePlan, serializePlan } from '../src/model/serialize';
import type { Item, Plan } from '../src/model/types';

const E = Math.PI / 2;
const WEST_FACING = E;
const EAST_FACING = 3 * E;
const NORTH = Math.PI;

/** Plan rotation that turns an object's front (+z) towards the direction (tx, ty). */
const facing = (tx: number, ty: number) => Math.atan2(-tx, ty);

function put(plan: Plan, type: string, x: number, y: number, rotation = 0, extra: Partial<Item> = {}): Plan {
  return addItem(plan, { ...createItem(type, { x, y }), rotation, ...extra });
}

/** West wall x at a given y, from the outermost nodes on that side. */
function westX(plan: Plan): (y: number) => number {
  const byY = new Map<number, number>();
  for (const n of Object.values(plan.nodes)) if (n.x < 2.0) byY.set(n.y, Math.min(byY.get(n.y) ?? Infinity, n.x));
  const pts = [...byY.entries()].sort((a, b) => a[0] - b[0]);
  return (y) => {
    if (y <= pts[0]![0]) return pts[0]![1];
    for (let i = 1; i < pts.length; i++) {
      const [y1, x1] = pts[i]!;
      const [y0, x0] = pts[i - 1]!;
      if (y <= y1) return x0 + ((x1 - x0) * (y - y0)) / (y1 - y0);
    }
    return pts.at(-1)![1];
  };
}

/** Whether a standing person fits at (x, y): clear of every object that has a floor footprint. */
function free(plan: Plan, x: number, y: number, clear = 0.45): boolean {
  return Object.values(plan.items).every((it) => {
    if (it.elevation > 0.5 || it.type.startsWith('person') || it.type === 'coffered-ceiling' || it.type === 'platform') return true;
    return Math.hypot(it.x - x, it.y - y) > Math.max(it.width, it.depth) / 2 + clear;
  });
}

/**
 * The three seated guests (Sketchfab characters). Each model's bounding box is centred on its
 * item, but the person's hips are where the model's origin was: this is how far (metres, in the
 * item's own axes) the item centre must sit from the seat so the guest lands on it.
 */
const GUESTS = [
  { type: 'guest-blue', shift: { x: 0.248, z: 0.114 } },
  { type: 'guest-talking', shift: { x: -0.021, z: 0.294 } },
  { type: 'guest-man', shift: { x: 0.01, z: 0.263 } },
] as const;

/** Seat a guest on the seat at (x, y) facing `rotation`; `n` picks which of the three. */
function seatGuest(plan: Plan, n: number, x: number, y: number, rotation: number, along = 0): Plan {
  const g = GUESTS[n % GUESTS.length]!;
  const cos = Math.cos(rotation);
  const sin = Math.sin(rotation);
  const lx = g.shift.x + along;
  const lz = g.shift.z;
  return put(plan, g.type, x + lx * cos - lz * sin, y + lx * sin + lz * cos, rotation);
}

export function staffDesign(source: Plan): Plan {
  let plan = source;
  const all = () => Object.values(plan.items);
  const wx = westX(plan);

  // Guests: every third chair (by position) has someone on it; chairs already face their table.
  const chairs = all()
    .filter((i) => i.type === 'chair' || i.type === 'bistro-chair')
    .sort((a, b) => a.y - b.y || a.x - b.x);
  let guest = 0;
  chairs.forEach((c, i) => {
    if (i % 3 === 0) plan = seatGuest(plan, guest++, c.x, c.y, c.rotation);
  });

  // Lounge: two on the armchairs facing the round tables, two on the sofa.
  const armchairs = all().filter((i) => i.type === 'armchair').sort((a, b) => a.y - b.y || a.x - b.x);
  for (const a of [armchairs[0], armchairs[3]]) if (a) plan = seatGuest(plan, guest++, a.x, a.y, a.rotation);
  const sofa = all().find((i) => i.type === 'modern-sofa');
  if (sofa) {
    for (const side of [-0.5, 0.55]) {
      // Along the sofa, then onto the seat.
      const sx = sofa.x + Math.cos(sofa.rotation) * side;
      const sy = sofa.y + Math.sin(sofa.rotation) * side;
      plan = seatGuest(plan, guest++, sx, sy, sofa.rotation);
    }
  }

  // Staff.
  const sink = all().find((i) => i.type === 'sink-compact');
  if (sink) plan = put(plan, 'person-dishwasher', sink.x, sink.y + 0.62, NORTH);
  const espresso = all().find((i) => i.type === 'espresso-machine');
  if (espresso) plan = put(plan, 'person-barista', espresso.x + 0.25, espresso.y - 0.78, 0);
  // The till sits on the same counter, at its far end from the espresso machine, facing the barista.
  const counter = all()
    .filter((i) => i.type === 'cafe-counter')
    .sort((p, q) => Math.hypot(p.x - (espresso?.x ?? 0), p.y - (espresso?.y ?? 0)) - Math.hypot(q.x - (espresso?.x ?? 0), q.y - (espresso?.y ?? 0)))[0];
  if (counter) plan = put(plan, 'cash-register', counter.x + counter.width / 2 - 0.35, counter.y + 0.05, Math.PI, { elevation: 1.1 });

  // Waiter: beside a table that has guests, on a side with room, turned to the table.
  const tables = all().filter((i) => i.type === 'table-square' || i.type === 'table-round').sort((a, b) => a.y - b.y);
  const hall = tables.filter((t) => t.y > 4.5 && t.y < 15.5 && t.x > wx(t.y) + 1.5 && t.x < 9.0);
  let waiterAt: { x: number; y: number; r: number } | null = null;
  for (const t of hall) {
    for (let k = 0; k < 8 && !waiterAt; k++) {
      const a = (k * Math.PI) / 4;
      const dx = Math.cos(a);
      const dy = Math.sin(a);
      const x = t.x + dx * 0.95;
      const y = t.y + dy * 0.95;
      if (x > wx(y) + 0.7 && x < 9.3 && free(plan, x, y)) waiterAt = { x, y, r: facing(-dx, -dy) };
    }
    if (waiterAt) break;
  }
  if (waiterAt) plan = put(plan, 'person-waiter', waiterAt.x, waiterAt.y, waiterAt.r);

  // Lighting. Chandeliers (1.3 m tall) hang from the 3.75 m ceiling underside, so they start at 2.45 m.
  for (const lamp of all().filter((i) => i.type === 'pendant-lamp')) plan = updateItem(plan, lamp.id, { elevation: 2.45 });
  const lounge = tables.filter((t) => t.x < 5.2 && t.y > 4.5 && t.y < 5.6);
  for (const t of lounge) plan = put(plan, 'pendant-lamp', t.x, t.y, 0, { elevation: 2.45 });

  // Spots over the table groups: one per 2.4 m cell, at the centre of its tables.
  const cells = new Map<string, Item[]>();
  for (const t of tables.filter((t) => t.y < 16.0 && !lounge.includes(t))) {
    const key = `${Math.floor(t.x / 2.4)}:${Math.floor(t.y / 2.4)}`;
    cells.set(key, [...(cells.get(key) ?? []), t]);
  }
  for (const group of cells.values()) {
    const x = group.reduce((s, t) => s + t.x, 0) / group.length;
    const y = group.reduce((s, t) => s + t.y, 0) / group.length;
    plan = put(plan, 'downlight', x, y);
  }
  // Kitchen and toilets.
  for (const [x, y] of [[2.6, 1.7], [3.9, 1.7], [5.0, 1.7], [1.75, 8.2], [3.2, 8.2]] as const) plan = put(plan, 'downlight', x, y);

  // Wall lights, clear of the air conditioners.
  for (const y of [5.0, 7.9, 10.2, 14.0]) plan = put(plan, 'wall-sconce', 9.6, y, WEST_FACING);
  for (const y of [9.4, 12.3, 14.6]) plan = put(plan, 'wall-sconce', wx(y) + 0.16, y, EAST_FACING);

  // Coffered illuminated ceiling in 2 m rows that follow the slanted west wall.
  const top = 0.3;
  const bottom = 16.1;
  const rows = 8;
  const rowD = (bottom - top) / rows;
  for (let r = 0; r < rows; r++) {
    const y0 = top + r * rowD;
    const west = Math.max(wx(y0), wx(y0 + rowD)) + 0.12;
    const east = 9.6;
    plan = put(plan, 'coffered-ceiling', (west + east) / 2, y0 + rowD / 2, 0, { width: east - west, depth: rowD });
  }
  return plan;
}

function main() {
  const [input = 'plan.json', output = 'plan-staffed.json'] = process.argv.slice(2);
  if (input === output) throw new Error('Refusing to overwrite the source plan: pick a different output file.');
  const source = parsePlan(readFileSync(input, 'utf8'));
  const result = staffDesign(source);
  for (const key of ['nodes', 'walls', 'openings'] as const) {
    if (JSON.stringify(result[key]) !== JSON.stringify(source[key])) throw new Error(`${key} changed: the structure must stay untouched`);
  }
  writeFileSync(output, serializePlan(result));
  const added = Object.keys(result.items).length - Object.keys(source.items).length;
  console.log(`${output}: ${added} objects added (${Object.keys(result.items).length} in total)`);
}

if (process.argv[1]?.endsWith('staff-plan.ts')) main();
