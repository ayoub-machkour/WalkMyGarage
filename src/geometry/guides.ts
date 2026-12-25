import { wallEnds } from '../model/queries';
import type { Item, Plan, Vec2 } from '../model/types';
import { itemBounds } from './clearance';

/**
 * Smart guide shown while dragging: a vertical (`axis: 'x'`, line x = value) or
 * horizontal (`axis: 'y'`) line spanning from `from` to `to` on the other axis.
 */
export interface Guide {
  axis: 'x' | 'y';
  value: number;
  from: number;
  to: number;
}

/** A line another object or wall offers to align with, and its extent on the other axis. */
interface Candidate {
  value: number;
  min: number;
  max: number;
}

function candidates(plan: Plan, movingId: string) {
  const xs: Candidate[] = [];
  const ys: Candidate[] = [];
  for (const other of Object.values(plan.items)) {
    if (other.id === movingId) continue;
    const b = itemBounds(other);
    for (const value of [other.x, b.minX, b.maxX]) xs.push({ value, min: b.minY, max: b.maxY });
    for (const value of [other.y, b.minY, b.maxY]) ys.push({ value, min: b.minX, max: b.maxX });
  }
  // Faces and centre lines of straight horizontal and vertical walls.
  for (const wall of Object.values(plan.walls)) {
    const { a, b } = wallEnds(plan, wall);
    const half = wall.thickness / 2;
    if (Math.abs(a.x - b.x) < 1e-6) {
      const min = Math.min(a.y, b.y);
      const max = Math.max(a.y, b.y);
      for (const value of [a.x - half, a.x, a.x + half]) xs.push({ value, min, max });
    } else if (Math.abs(a.y - b.y) < 1e-6) {
      const min = Math.min(a.x, b.x);
      const max = Math.max(a.x, b.x);
      for (const value of [a.y - half, a.y, a.y + half]) ys.push({ value, min, max });
    }
  }
  return { xs, ys };
}

/** Best alignment on one axis: how far to shift, and the matched line. */
function bestMatch(own: readonly number[], others: readonly Candidate[], tolerance: number) {
  let best: { shift: number; target: Candidate } | null = null;
  for (const v of own) {
    for (const c of others) {
      const shift = c.value - v;
      if (Math.abs(shift) <= tolerance && (!best || Math.abs(shift) < Math.abs(best.shift))) best = { shift, target: c };
    }
  }
  return best;
}

export interface Alignment {
  at: Vec2;
  snappedX: boolean;
  snappedY: boolean;
  guides: Guide[];
}

/**
 * Align an item placed at `at` with the edges and centres of other objects and
 * with straight wall faces, like smart guides in a drawing program.
 * `tolerance` is in metres.
 */
export function alignItem(plan: Plan, item: Item, at: Vec2, tolerance: number): Alignment {
  const { xs, ys } = candidates(plan, item.id);
  const placed = { ...item, x: at.x, y: at.y };
  const b = itemBounds(placed);
  const mx = bestMatch([at.x, b.minX, b.maxX], xs, tolerance);
  const my = bestMatch([at.y, b.minY, b.maxY], ys, tolerance);
  const dx = mx?.shift ?? 0;
  const dy = my?.shift ?? 0;
  const guides: Guide[] = [];
  if (mx) {
    guides.push({
      axis: 'x',
      value: mx.target.value,
      from: Math.min(mx.target.min, b.minY + dy),
      to: Math.max(mx.target.max, b.maxY + dy),
    });
  }
  if (my) {
    guides.push({
      axis: 'y',
      value: my.target.value,
      from: Math.min(my.target.min, b.minX + dx),
      to: Math.max(my.target.max, b.maxX + dx),
    });
  }
  return { at: { x: at.x + dx, y: at.y + dy }, snappedX: !!mx, snappedY: !!my, guides };
}
