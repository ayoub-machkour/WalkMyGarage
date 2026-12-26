import type { Id, Item, ItemCrop, Plan, Vec2 } from './types';

export const NO_CROP: ItemCrop = { left: 0, right: 0, back: 0, front: 0 };
export type CropSide = keyof ItemCrop;
export const CROP_SIDES: CropSide[] = ['left', 'right', 'back', 'front'];

/** Least size that must remain along each axis. */
const MIN_LEFT = 0.05;

export const hasCrop = (item: Item): boolean => !!item.crop && CROP_SIDES.some((s) => item.crop![s] > 1e-9);

/** The crop of an item, or none. */
export const cropOf = (item: Item): ItemCrop => item.crop ?? NO_CROP;

/** What remains of the box, in the object's own axes (x across, z front to back), centred on it. */
export function keptBox(item: Item): { x0: number; x1: number; z0: number; z1: number } {
  const c = cropOf(item);
  return {
    x0: -item.width / 2 + c.left,
    x1: item.width / 2 - c.right,
    z0: -item.depth / 2 + c.back,
    z1: item.depth / 2 - c.front,
  };
}

/** Corners of the part that remains, in plan coordinates (the whole box when nothing is cropped). */
export function croppedCorners(item: Item): Vec2[] {
  const { x0, x1, z0, z1 } = keptBox(item);
  const cos = Math.cos(item.rotation);
  const sin = Math.sin(item.rotation);
  return [
    [x0, z0],
    [x1, z0],
    [x1, z1],
    [x0, z1],
  ].map(([lx, lz]) => ({ x: item.x + lx! * cos - lz! * sin, y: item.y + lx! * sin + lz! * cos }));
}

/** Crop one or more sides (metres, never negative); the object always keeps a sliver of each axis. */
export function setCrop(plan: Plan, id: Id, patch: Partial<ItemCrop>): Plan {
  const item = plan.items[id];
  if (!item) return plan;
  const next: Record<CropSide, number> = { ...cropOf(item) };
  for (const side of CROP_SIDES) if (patch[side] !== undefined) next[side] = Math.max(0, patch[side]!);
  // The sides being edited give way to the room that is left.
  const limit = (a: CropSide, b: CropSide, size: number) => {
    const room = Math.max(0, size - MIN_LEFT);
    const edited = [a, b].filter((s) => patch[s] !== undefined);
    if (next[a] + next[b] <= room) return;
    for (const s of edited.length ? edited : [a, b]) next[s] = Math.max(0, room - next[s === a ? b : a]);
  };
  limit('left', 'right', item.width);
  limit('back', 'front', item.depth);
  const { crop: _old, ...rest } = item;
  const cropped = CROP_SIDES.some((s) => next[s] > 1e-9);
  return { ...plan, items: { ...plan.items, [id]: cropped ? { ...rest, crop: next as ItemCrop } : rest } };
}

export const resetCrop = (plan: Plan, id: Id): Plan => setCrop(plan, id, NO_CROP);
