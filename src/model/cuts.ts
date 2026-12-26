import { pointInPolygon } from '../geometry/vec';
import { itemCorners } from './items';
import type { Id, Item, Plan, Vec2 } from './types';

/** Objects that sit in a counter top and can be cut into a block, like an extrude cut. */
const CUTTABLE = new Set(['sink', 'washbasin', 'sink-compact']);
export const isCuttable = (type: string): boolean => CUTTABLE.has(type);

/** Keeps the hole off the very edge of the block so it stays a clean hole. */
const EDGE = 0.01;

/** The block whose footprint holds the centre of this object, if any (the last drawn wins). */
export function blockUnder(plan: Plan, id: Id): Item | undefined {
  const item = plan.items[id];
  if (!item || !isCuttable(item.type)) return undefined;
  const centre = { x: item.x, y: item.y };
  return Object.values(plan.items)
    .filter((b) => b.type === 'block' && b.id !== id && pointInPolygon(centre, itemCorners(b)))
    .at(-1);
}

/** Sutherland-Hodgman clip of a polygon to an axis-aligned box. */
function clipToBox(poly: Vec2[], x0: number, x1: number, y0: number, y1: number): Vec2[] {
  const edges: [(p: Vec2) => number][] = [
    [(p) => p.x - x0],
    [(p) => x1 - p.x],
    [(p) => p.y - y0],
    [(p) => y1 - p.y],
  ];
  let out = poly;
  for (const [side] of edges) {
    const input = out;
    out = [];
    input.forEach((cur, i) => {
      const prev = input[(i + input.length - 1) % input.length]!;
      const dc = side(cur);
      const dp = side(prev);
      if (dc >= 0 !== dp >= 0) {
        const t = dp / (dp - dc);
        out.push({ x: prev.x + (cur.x - prev.x) * t, y: prev.y + (cur.y - prev.y) * t });
      }
      if (dc >= 0) out.push(cur);
    });
    if (!out.length) break;
  }
  return out;
}

/**
 * Holes cut through a block, as outlines in the block's own axes (metres from its centre,
 * x across, y along its depth). Each hole is the footprint of a sink cut into it.
 */
export function holesIn(block: Item, items: readonly Item[]): Vec2[][] {
  const cos = Math.cos(block.rotation);
  const sin = Math.sin(block.rotation);
  const hw = block.width / 2 - EDGE;
  const hd = block.depth / 2 - EDGE;
  const holes: Vec2[][] = [];
  for (const sink of items) {
    if (sink.cutInto !== block.id || !isCuttable(sink.type)) continue;
    const local = itemCorners(sink).map((c) => {
      const dx = c.x - block.x;
      const dy = c.y - block.y;
      return { x: dx * cos + dy * sin, y: -dx * sin + dy * cos };
    });
    const clipped = clipToBox(local, -hw, hw, -hd, hd);
    if (clipped.length >= 3) holes.push(clipped);
  }
  return holes;
}

/** Cut a sink into the block under it (or stop cutting). */
export function setCut(plan: Plan, sinkId: Id, cut: boolean): Plan {
  const sink = plan.items[sinkId];
  if (!sink || !isCuttable(sink.type)) return plan;
  const { cutInto: _old, ...rest } = sink;
  if (!cut) return { ...plan, items: { ...plan.items, [sinkId]: rest } };
  const block = blockUnder(plan, sinkId);
  if (!block) return plan;
  return { ...plan, items: { ...plan.items, [sinkId]: { ...rest, cutInto: block.id } } };
}

/** True when a sink sits in a block and has not been cut into it yet. */
export function canOfferCut(plan: Plan, sinkId: Id): boolean {
  const sink = plan.items[sinkId];
  return !!sink && isCuttable(sink.type) && !sink.cutInto && !!blockUnder(plan, sinkId);
}
