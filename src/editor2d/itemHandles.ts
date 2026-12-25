import type { Item, Vec2 } from '../model/types';

/** Distance in metres from the item's edge to its rotation handle. */
const HANDLE_GAP = 0.35;

/** Rotation handle position: in front of the item's top edge, following its rotation. */
export function rotationHandle(item: Item, scale: number): Vec2 {
  const reach = item.depth / 2 + Math.max(HANDLE_GAP, 22 / scale);
  return { x: item.x + Math.sin(item.rotation) * reach, y: item.y - Math.cos(item.rotation) * reach };
}

/** Item rotation that points its handle towards `p`, optionally snapped to `step` radians. */
export function rotationTowards(item: Item, p: Vec2, step = 0): number {
  let angle = Math.atan2(p.x - item.x, -(p.y - item.y));
  if (step > 0) angle = Math.round(angle / step) * step;
  const full = 2 * Math.PI;
  return ((angle % full) + full) % full;
}
