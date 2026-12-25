import { createItem, itemCorners } from '../model/items';
import { newId } from '../model/ids';
import type { Item, Plan, Vec2 } from '../model/types';
import { pointInPolygon } from './vec';

/** A table with its chairs, laid out around the table centre. */
export type SetStyle = 'square-4' | 'square-2' | 'round-4' | 'bistro-2';

export const SET_STYLES: { id: SetStyle; label: string }[] = [
  { id: 'square-4', label: 'Square table, 4 chairs' },
  { id: 'square-2', label: 'Square table, 2 chairs' },
  { id: 'round-4', label: 'Round table, 4 bistro chairs' },
  { id: 'bistro-2', label: 'Small round table, 2 bistro chairs' },
];

export interface FurnishOptions {
  style: SetStyle;
  /** Most sets to place; null fills the area. */
  count: number | null;
  /** Free walkway between neighbouring sets and around other objects (0.90 m is the café norm). */
  aisle: number;
}

export const DEFAULT_FURNISH: FurnishOptions = { style: 'square-4', count: null, aisle: 0.9 };

/** How far a chair slides under the table edge. */
const TUCK = 0.12;
/** Gap kept between a set and the wall faces. */
const WALL_MARGIN = 0.2;
/** Keeps edge sets strictly inside, where point-in-polygon and touch tests are reliable. */
const EPS = 1e-6;

/** Chair sides: unit offset from the table and the rotation that turns the chair's front to the table. */
const SIDES = {
  north: { dx: 0, dy: -1, rotation: 0 },
  south: { dx: 0, dy: 1, rotation: Math.PI },
  west: { dx: -1, dy: 0, rotation: (3 * Math.PI) / 2 },
  east: { dx: 1, dy: 0, rotation: Math.PI / 2 },
} as const;

interface SetSpec {
  table: string;
  tableSize?: number;
  chair: string;
  sides: (keyof typeof SIDES)[];
}

const SPECS: Record<SetStyle, SetSpec> = {
  'square-4': { table: 'table-square', chair: 'chair', sides: ['north', 'south', 'west', 'east'] },
  'square-2': { table: 'table-square', chair: 'chair', sides: ['north', 'south'] },
  'round-4': { table: 'table-round', chair: 'bistro-chair', sides: ['north', 'south', 'west', 'east'] },
  'bistro-2': { table: 'table-round', tableSize: 0.6, chair: 'bistro-chair', sides: ['north', 'south'] },
};

/** One table and its chairs centred on `at`. */
export function tableSet(style: SetStyle, at: Vec2): Item[] {
  const spec = SPECS[style];
  const base = createItem(spec.table, at, newId('i'));
  const table = spec.tableSize ? { ...base, width: spec.tableSize, depth: spec.tableSize } : base;
  const chairs = spec.sides.map((side) => {
    const { dx, dy, rotation } = SIDES[side];
    const chair = createItem(spec.chair, at, newId('i'));
    const reach = (dx ? table.width : table.depth) / 2 + chair.depth / 2 - TUCK;
    return { ...chair, x: at.x + dx * reach, y: at.y + dy * reach, rotation };
  });
  return [table, ...chairs];
}

interface Box {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

function boxOf(points: readonly Vec2[]): Box {
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  return { minX: Math.min(...xs), minY: Math.min(...ys), maxX: Math.max(...xs), maxY: Math.max(...ys) };
}

const grow = (b: Box, m: number): Box => ({ minX: b.minX - m, minY: b.minY - m, maxX: b.maxX + m, maxY: b.maxY + m });
const overlaps = (a: Box, b: Box) => a.minX < b.maxX && b.minX < a.maxX && a.minY < b.maxY && b.minY < a.maxY;
const corners = (b: Box): Vec2[] => [
  { x: b.minX, y: b.minY },
  { x: b.maxX, y: b.minY },
  { x: b.maxX, y: b.maxY },
  { x: b.minX, y: b.maxY },
];

/** Does the segment a-b pass through the box? (Liang-Barsky clipping.) */
function segmentHitsBox(a: Vec2, b: Vec2, box: Box): boolean {
  let t0 = 0;
  let t1 = 1;
  const d = { x: b.x - a.x, y: b.y - a.y };
  const edges: [number, number][] = [
    [-d.x, a.x - box.minX],
    [d.x, box.maxX - a.x],
    [-d.y, a.y - box.minY],
    [d.y, box.maxY - a.y],
  ];
  for (const [p, q] of edges) {
    if (p === 0) {
      if (q < 0) return false;
    } else {
      const t = q / p;
      if (p < 0) t0 = Math.max(t0, t);
      else t1 = Math.min(t1, t);
      if (t0 > t1) return false;
    }
  }
  return true;
}

/** True when the box lies fully inside the area, clear of every wall. */
function fitsArea(plan: Plan, area: readonly Vec2[], box: Box): boolean {
  const inner = grow(box, WALL_MARGIN - EPS);
  if (!corners(inner).every((c) => pointInPolygon(c, area))) return false;
  // A concave area (L-shaped room) can poke a corner into the box.
  if (area.some((p) => p.x > inner.minX && p.x < inner.maxX && p.y > inner.minY && p.y < inner.maxY)) return false;
  return Object.values(plan.walls).every((w) => {
    const a = plan.nodes[w.a];
    const b = plan.nodes[w.b];
    return !a || !b || !segmentHitsBox(a, b, grow(inner, w.thickness / 2 - EPS));
  });
}

/**
 * Lay out table sets on a regular grid inside `area` (a room's inner outline or a drawn
 * rectangle), centred, keeping `aisle` between sets and around existing objects.
 * Returns the new items; the plan is not changed.
 */
export function furnishArea(plan: Plan, area: readonly Vec2[], options: FurnishOptions): Item[] {
  const sample = tableSet(options.style, { x: 0, y: 0 });
  const footprint = boxOf(sample.flatMap(itemCorners));
  const fw = footprint.maxX - footprint.minX;
  const fd = footprint.maxY - footprint.minY;
  const bounds = grow(boxOf(area), -WALL_MARGIN);
  const width = bounds.maxX - bounds.minX;
  const depth = bounds.maxY - bounds.minY;
  const nx = Math.floor((width + options.aisle) / (fw + options.aisle));
  const ny = Math.floor((depth + options.aisle) / (fd + options.aisle));
  if (nx < 1 || ny < 1) return [];

  // Centre the grid so the leftover space is shared evenly on both sides.
  const x0 = bounds.minX + (width - (nx * fw + (nx - 1) * options.aisle)) / 2 + fw / 2;
  const y0 = bounds.minY + (depth - (ny * fd + (ny - 1) * options.aisle)) / 2 + fd / 2;
  const obstacles = Object.values(plan.items).map((i) => grow(boxOf(itemCorners(i)), options.aisle / 2));
  const limit = options.count ?? Infinity;
  const placed: Item[] = [];
  for (let j = 0; j < ny && placed.length / sample.length < limit; j++) {
    for (let i = 0; i < nx && placed.length / sample.length < limit; i++) {
      const at = { x: x0 + i * (fw + options.aisle), y: y0 + j * (fd + options.aisle) };
      const box = { minX: at.x - fw / 2, maxX: at.x + fw / 2, minY: at.y - fd / 2, maxY: at.y + fd / 2 };
      if (!fitsArea(plan, area, box) || obstacles.some((o) => overlaps(o, box))) continue;
      placed.push(...tableSet(options.style, at));
    }
  }
  return placed;
}

/** Rectangle corners from two opposite points, for a drawn area. */
export function rectangleArea(p1: Vec2, p2: Vec2): Vec2[] {
  return corners(boxOf([p1, p2]));
}
