import { itemCorners, moveItem } from '../model/items';
import type { Id, Item, Plan, Vec2 } from '../model/types';
import { footprintPolygon, wallFootprint } from './footprint';
import { cross, pointInPolygon, sub } from './vec';

export type Side = 'left' | 'right' | 'up' | 'down';

export const SIDES: readonly Side[] = ['left', 'right', 'up', 'down'];

const DIRECTION: Record<Side, Vec2> = {
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
};

/** Free distance from one side of an object to the nearest wall face, along a plan axis. */
export interface Clearance {
  side: Side;
  wallId: Id;
  /** Point on the object's bounding box. */
  from: Vec2;
  /** Point on the wall face. */
  to: Vec2;
  distance: number;
}

/** Axis-aligned bounds of an item's (possibly rotated) footprint. */
export function itemBounds(item: Item) {
  const corners = itemCorners(item);
  const xs = corners.map((c) => c.x);
  const ys = corners.map((c) => c.y);
  return { minX: Math.min(...xs), maxX: Math.max(...xs), minY: Math.min(...ys), maxY: Math.max(...ys) };
}

/** Distance along the ray `o + t·d` to segment p→q, or null if they do not meet. */
function raySegment(o: Vec2, d: Vec2, p: Vec2, q: Vec2): number | null {
  const e = sub(q, p);
  const denom = cross(d, e);
  if (Math.abs(denom) < 1e-12) return null;
  const op = sub(p, o);
  const t = cross(op, e) / denom;
  const u = cross(op, d) / denom;
  return t >= -1e-9 && u >= -1e-9 && u <= 1 + 1e-9 ? t : null;
}

/**
 * Clearances on the four plan sides of an item, measured from its bounding box
 * through its centre line. Walls the item sits inside (a column built into a wall)
 * are ignored so the measure goes to the next free face.
 */
export function itemClearances(plan: Plan, item: Item, maxDistance = 60): Clearance[] {
  const b = itemBounds(item);
  const center = { x: item.x, y: item.y };
  const walls = Object.values(plan.walls)
    .map((wall) => ({ id: wall.id, poly: footprintPolygon(wallFootprint(plan, wall)) }))
    .filter((w) => !pointInPolygon(center, w.poly));

  const out: Clearance[] = [];
  for (const side of SIDES) {
    const d = DIRECTION[side];
    const from =
      side === 'left' ? { x: b.minX, y: center.y }
      : side === 'right' ? { x: b.maxX, y: center.y }
      : side === 'up' ? { x: center.x, y: b.minY }
      : { x: center.x, y: b.maxY };
    let best: { t: number; wallId: Id } | null = null;
    for (const w of walls) {
      for (let i = 0; i < w.poly.length; i++) {
        const t = raySegment(from, d, w.poly[i]!, w.poly[(i + 1) % w.poly.length]!);
        if (t !== null && t <= maxDistance && (!best || t < best.t)) best = { t, wallId: w.id };
      }
    }
    if (best) {
      out.push({
        side,
        wallId: best.wallId,
        from,
        to: { x: from.x + d.x * best.t, y: from.y + d.y * best.t },
        distance: best.t,
      });
    }
  }
  return out;
}

/** Move an item along one axis so its clearance on `side` becomes `value` metres. */
export function setClearance(plan: Plan, itemId: Id, side: Side, value: number): Plan {
  const item = plan.items[itemId];
  if (!item || !Number.isFinite(value) || value < 0) return plan;
  const current = itemClearances(plan, item).find((c) => c.side === side);
  if (!current) return plan;
  const shift = current.distance - value;
  const d = DIRECTION[side];
  return moveItem(plan, itemId, { x: item.x + d.x * shift, y: item.y + d.y * shift });
}
