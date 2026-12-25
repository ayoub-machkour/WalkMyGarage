import { itemCorners } from '../model/items';
import type { Item, Vec2 } from '../model/types';
import { distance, normalize, sub } from './vec';

export type SizeSide = 'width' | 'depth';

/** One of an object's own dimensions, as the edge it measures and the way "outside" points. */
export interface SizeLine {
  readonly side: SizeSide;
  readonly from: Vec2;
  readonly to: Vec2;
  /** Unit vector pointing away from the object, perpendicular to the edge. */
  readonly outward: Vec2;
  /** Length in metres. */
  readonly value: number;
}

/**
 * The width (along the object's x) and depth (along its y) of an object, drawn on its back and
 * right edges in plan, so they stay readable at any rotation.
 */
export function itemSizeLines(item: Item): SizeLine[] {
  const [a, b, c] = itemCorners(item);
  const centre = { x: item.x, y: item.y };
  const line = (side: SizeSide, from: Vec2, to: Vec2): SizeLine => {
    const mid = { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 };
    return { side, from, to, outward: normalize(sub(mid, centre)), value: distance(from, to) };
  };
  return [line('width', a!, b!), line('depth', b!, c!)];
}
