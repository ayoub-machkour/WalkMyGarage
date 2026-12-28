import { derivePlanGeometry } from '../geometry/derive';
import { addItem, createItem } from '../model/items';
import type { MaterialId, Surface } from '../model/materials';
import type { Item, Plan, Wall } from '../model/types';

/**
 * The colour scheme of the café, kept in one place. It is a warm Moroccan-contemporary palette:
 * sand tadelakt walls against the dark slate floor, cream marble tables, deep emerald chairs,
 * terracotta bistro chairs that echo the real building, saffron armchairs and an emerald U sofa.
 */
export const PALETTE = {
  wall: { material: 'plaster', color: '#e6d6bc' },
  column: { material: 'plaster', color: '#e6d6bc' },
  table: { material: 'marble', color: '#f3e8cf' },
  chair: { material: 'fabric', color: '#2b5748' },
  bistroChair: { material: 'paint', color: '#b4583a' },
  armchair: { material: 'fabric', color: '#c4963f' },
  sofa: { material: 'fabric', color: '#2b5748' },
} as const satisfies Record<string, Surface>;

/** Finishes a wall may have and still be repainted: anything else was chosen on purpose (glass, marble, brick...). */
const REPAINTABLE: ReadonlySet<MaterialId> = new Set(['paint', 'plaster', 'concrete', 'tiles-white', 'house-stucco']);

const TABLES = new Set(['table-square', 'table-round', 'table-long']);

/** A new item that stands on the counter beside the espresso machine, facing the barista. */
const COUNTER_EXTRAS = [
  { type: 'coffee-grinder', gap: 0.06 },
  { type: 'blender', gap: 0.06 },
  { type: 'teapot', gap: 0.06 },
] as const;

function paintWalls(plan: Plan): Plan {
  const exterior = new Set(derivePlanGeometry(plan).walls.filter((w) => w.exterior).map((w) => w.id));
  const walls: Record<string, Wall> = {};
  for (const wall of Object.values(plan.walls)) {
    const outside = wall.surface ?? plan.settings.wallSurface;
    if (exterior.has(wall.id)) {
      // Only the inside face changes: the outside keeps the house.
      walls[wall.id] = { ...wall, inner: PALETTE.wall };
    } else if (REPAINTABLE.has(outside.material) && (!wall.inner || REPAINTABLE.has(wall.inner.material))) {
      // A wall inside the café shows the same finish on both faces.
      walls[wall.id] = { ...wall, surface: PALETTE.wall, inner: PALETTE.wall };
    } else {
      walls[wall.id] = wall;
    }
  }
  return { ...plan, walls };
}

/** Rotation that turns an object's front towards (tx, ty): the plan's convention. */
const facing = (tx: number, ty: number) => Math.atan2(-tx, ty);

function paintItems(plan: Plan): Plan {
  const items: Record<string, Item> = {};
  for (const item of Object.values(plan.items)) {
    let surface: Surface | undefined;
    if (TABLES.has(item.type)) surface = PALETTE.table;
    else if (item.type === 'chair') surface = PALETTE.chair;
    else if (item.type === 'bistro-chair') surface = PALETTE.bistroChair;
    else if (item.type === 'armchair') surface = PALETTE.armchair;
    else if (item.type === 'column') surface = PALETTE.column;
    items[item.id] = surface ? { ...item, surface } : item;
  }
  return { ...plan, items };
}

/**
 * Swap a straight sofa for the U-shaped one. The back stays against the wall and the rotation does
 * not change; only the sofa itself grows towards its front to make room for the two arms.
 */
function uSofa(plan: Plan, depth = 1.13): Plan {
  const items: Record<string, Item> = { ...plan.items };
  for (const item of Object.values(plan.items)) {
    if (item.type !== 'modern-sofa' && item.type !== 'sofa') continue;
    const grow = (depth - item.depth) / 2;
    const front = { x: -Math.sin(item.rotation), y: Math.cos(item.rotation) };
    items[item.id] = {
      ...item,
      type: 'sofa-u',
      depth,
      height: 0.82,
      x: item.x + front.x * grow,
      y: item.y + front.y * grow,
      surface: PALETTE.sofa,
    };
  }
  return { ...plan, items };
}

/** Coffee grinder, blender and Moroccan teapot on the counter, to the right of the espresso machine. */
function stockCounter(plan: Plan): Plan {
  const espresso = Object.values(plan.items).find((i) => i.type === 'espresso-machine');
  if (!espresso) return plan;
  // Right of the machine as the barista sees it: the direction their own right hand points to.
  const front = { x: -Math.sin(espresso.rotation), y: Math.cos(espresso.rotation) };
  const right = { x: -front.y, y: front.x };
  const till = Object.values(plan.items)
    .filter((i) => i.type === 'pos' || i.type === 'cash-register')
    .map((i) => (i.x - espresso.x) * right.x + (i.y - espresso.y) * right.y)
    .filter((s) => s > espresso.width / 2)
    .sort((a, b) => a - b)[0];
  let reach = espresso.width / 2 + 0.1;
  let next = plan;
  for (const { type, gap } of COUNTER_EXTRAS) {
    const made = createItem(type, { x: 0, y: 0 });
    const half = made.width / 2;
    // Stop when the next piece would touch the till.
    if (till !== undefined && reach + made.width + gap > till - 0.2) break;
    const s = reach + half;
    next = addItem(next, {
      ...made,
      x: espresso.x + right.x * s,
      y: espresso.y + right.y * s,
      rotation: espresso.rotation,
      elevation: espresso.elevation,
    });
    reach += made.width + gap;
  }
  return next;
}

/** Facing helper kept for callers that place more items. */
export { facing };

/**
 * A designed copy of the plan: colours and finishes for walls, tables, chairs, armchairs and columns,
 * the sofa as one U, and a few counter machines. Walls, openings and the position of every other
 * item are left exactly as they were.
 */
export function designPlan(plan: Plan): Plan {
  return stockCounter(uSofa(paintItems(paintWalls(plan))));
}
