import type { Vec2 } from '../model/types';
import { MAX_SCALE, MIN_SCALE, toPlan, type Viewport } from './viewport';

const mid = (a: Vec2, b: Vec2): Vec2 => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
const dist = (a: Vec2, b: Vec2) => Math.hypot(a.x - b.x, a.y - b.y);

/**
 * Two-finger pan + pinch zoom: the plan point under the fingers' midpoint stays
 * under the new midpoint, and the zoom follows the change in finger spread.
 */
export function pinch(v: Viewport, before: [Vec2, Vec2], after: [Vec2, Vec2]): Viewport {
  const d0 = dist(...before);
  const d1 = dist(...after);
  const factor = d0 > 1 ? d1 / d0 : 1;
  const scale = Math.min(MAX_SCALE, Math.max(MIN_SCALE, v.scale * factor));
  const anchor = toPlan(v, mid(...before));
  const m1 = mid(...after);
  return { scale, ox: m1.x - anchor.x * scale, oy: m1.y - anchor.y * scale };
}
