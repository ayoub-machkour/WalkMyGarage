import { catalogEntry } from '../catalog/catalog';
import { newId } from './ids';
import { clamp, LIMITS } from './limits';
import type { Id, Item, Plan, Vec2 } from './types';

export function createItem(type: string, at: Vec2, id: Id = newId('i')): Item {
  const e = catalogEntry(type);
  return {
    id,
    type,
    x: at.x,
    y: at.y,
    rotation: 0,
    width: e?.width ?? 0.6,
    depth: e?.depth ?? 0.6,
    height: e?.height ?? 0.8,
    elevation: e?.elevation ?? 0,
    locked: e?.locked ?? false,
  };
}

export function addItem(plan: Plan, item: Item): Plan {
  return { ...plan, items: { ...plan.items, [item.id]: item } };
}

export type ItemPatch = Partial<Omit<Item, 'id' | 'type'>>;

export function updateItem(plan: Plan, id: Id, patch: ItemPatch): Plan {
  const item = plan.items[id];
  if (!item) return plan;
  const next: Item = {
    ...item,
    ...patch,
    width: clamp(patch.width ?? item.width, 0.02, LIMITS.itemSize),
    depth: clamp(patch.depth ?? item.depth, 0.02, LIMITS.itemSize),
    height: clamp(patch.height ?? item.height, 0.005, LIMITS.itemSize),
    elevation: clamp(patch.elevation ?? item.elevation, 0, LIMITS.itemElevation),
  };
  return { ...plan, items: { ...plan.items, [id]: next } };
}

/**
 * Which side of an object stays put when one of its sizes changes: `both` grows or shrinks
 * around the centre, `start` keeps the far (end) side fixed so only the start side moves,
 * `end` keeps the start side fixed. Width: start = left, end = right. Depth: start = back,
 * end = front. Height: start = down (the top stays), end = up (the base stays).
 */
export type Grow = 'both' | 'start' | 'end';

export interface ResizeAnchor {
  readonly width: Grow;
  readonly depth: Grow;
  readonly height: Grow;
}

export const DEFAULT_ANCHOR: ResizeAnchor = { width: 'both', depth: 'both', height: 'end' };

/** Offset of the centre when a size changes by `delta`: half of it toward the side that grows. */
const shift = (grow: Grow, delta: number): number => (grow === 'both' ? 0 : grow === 'end' ? delta / 2 : -delta / 2);

/** Change width, depth and/or height, keeping the chosen sides of the object where they are. */
export function resizeItem(
  plan: Plan,
  id: Id,
  sizes: { width?: number; depth?: number; height?: number },
  anchor: ResizeAnchor = DEFAULT_ANCHOR,
): Plan {
  const item = plan.items[id];
  if (!item) return plan;
  const sized = updateItem(plan, id, sizes).items[id]!;
  const dw = sized.width - item.width;
  const dd = sized.depth - item.depth;
  const dh = sized.height - item.height;
  const c = Math.cos(item.rotation);
  const s = Math.sin(item.rotation);
  const along = shift(anchor.width, dw);
  const deep = shift(anchor.depth, dd);
  return updateItem(plan, id, {
    ...sizes,
    x: item.x + along * c - deep * s,
    y: item.y + along * s + deep * c,
    // Up keeps the base fixed; down keeps the top fixed; both grows around the middle.
    elevation: item.elevation + (anchor.height === 'start' ? -dh : anchor.height === 'both' ? -dh / 2 : 0),
  });
}

export function moveItem(plan: Plan, id: Id, at: Vec2): Plan {
  return updateItem(plan, id, { x: at.x, y: at.y });
}

/** Rotate by `delta` radians, normalised to [0, 2π). */
export function rotateItem(plan: Plan, id: Id, delta: number): Plan {
  const item = plan.items[id];
  if (!item) return plan;
  const full = 2 * Math.PI;
  return updateItem(plan, id, { rotation: (((item.rotation + delta) % full) + full) % full });
}

export function deleteItem(plan: Plan, id: Id): Plan {
  if (!plan.items[id]) return plan;
  const { [id]: _gone, ...items } = plan.items;
  return { ...plan, items };
}

export function duplicateItem(plan: Plan, id: Id, newItemId: Id = newId('i')): Plan {
  const item = plan.items[id];
  if (!item) return plan;
  return addItem(plan, { ...item, id: newItemId, x: item.x + 0.3, y: item.y + 0.3 });
}

/** Copies of several objects, each nudged by `offset`; returns the new plan and the copies' ids. */
export function duplicateItems(plan: Plan, ids: readonly Id[], offset: Vec2 = { x: 0.3, y: 0.3 }): { plan: Plan; ids: Id[] } {
  const copies = ids.flatMap((id) => {
    const item = plan.items[id];
    return item ? [{ ...item, id: newId('i'), x: item.x + offset.x, y: item.y + offset.y }] : [];
  });
  return { plan: addItems(plan, copies), ids: copies.map((c) => c.id) };
}

/** Footprint corners (rectangle), in plan coordinates. */
export function itemCorners(item: Item): Vec2[] {
  const c = Math.cos(item.rotation);
  const s = Math.sin(item.rotation);
  const hw = item.width / 2;
  const hd = item.depth / 2;
  return [
    [-hw, -hd],
    [hw, -hd],
    [hw, hd],
    [-hw, hd],
  ].map(([lx, ly]) => ({ x: item.x + lx! * c - ly! * s, y: item.y + lx! * s + ly! * c }));
}

/** Point in item-local coordinates (x along width, y along depth). */
export function toItemLocal(item: Item, p: Vec2): Vec2 {
  const dx = p.x - item.x;
  const dy = p.y - item.y;
  const c = Math.cos(item.rotation);
  const s = Math.sin(item.rotation);
  return { x: dx * c + dy * s, y: -dx * s + dy * c };
}

export function itemContains(item: Item, p: Vec2, margin = 0): boolean {
  const l = toItemLocal(item, p);
  if (catalogEntry(item.type)?.round) {
    return (l.x / (item.width / 2 + margin)) ** 2 + (l.y / (item.depth / 2 + margin)) ** 2 <= 1;
  }
  return Math.abs(l.x) <= item.width / 2 + margin && Math.abs(l.y) <= item.depth / 2 + margin;
}

/** Move several objects by the same offset from their positions in `base`; locked ones stay. */
export function moveItemsBy(plan: Plan, base: Plan, ids: readonly Id[], delta: Vec2): Plan {
  let next = plan;
  for (const id of ids) {
    const from = base.items[id];
    if (from && !from.locked) next = moveItem(next, id, { x: from.x + delta.x, y: from.y + delta.y });
  }
  return next;
}

export function addItems(plan: Plan, items: readonly Item[]): Plan {
  if (items.length === 0) return plan;
  return { ...plan, items: { ...plan.items, ...Object.fromEntries(items.map((i) => [i.id, i])) } };
}
