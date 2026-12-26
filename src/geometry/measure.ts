import { croppedCorners } from '../model/crop';
import { openingCenter } from '../model/openings';
import { catalogEntry } from '../catalog/catalog';
import type { Plan, Vec2 } from '../model/types';
import { footprintPolygon, wallFootprint } from './footprint';
import type { Hit } from './hitTest';
import { add, distance, pointInPolygon, projectOnSegment, scale } from './vec';
import { openingFrame } from './wallPieces';

/** What can be measured: objects, walls, openings and corners. */
export type MeasureHit = Extract<Hit, { kind: 'item' | 'wall' | 'opening' | 'node' }>;

export interface Shape {
  label: string;
  /** Outline; a single point for a corner. */
  polygon: Vec2[];
  center: Vec2;
}

export interface Measurement {
  /** Closest points of the two shapes (equal when they touch or overlap). */
  from: Vec2;
  to: Vec2;
  /** Shortest distance between the two outlines: 0 when they touch or overlap. */
  gap: number;
  /** Distance between the two centres, and its parts along x and y. */
  centers: number;
  dx: number;
  dy: number;
}

export const isMeasurable = (hit: Hit): hit is MeasureHit =>
  hit.kind === 'item' || hit.kind === 'wall' || hit.kind === 'opening' || hit.kind === 'node';

/** The outline and centre of what a hit points at, or null if it no longer exists. */
export function shapeOf(plan: Plan, hit: MeasureHit): Shape | null {
  switch (hit.kind) {
    case 'item': {
      const item = plan.items[hit.id];
      return item ? { label: catalogEntry(item.type)?.name ?? item.type, polygon: croppedCorners(item), center: { x: item.x, y: item.y } } : null;
    }
    case 'wall': {
      const wall = plan.walls[hit.id];
      if (!wall) return null;
      const a = plan.nodes[wall.a]!;
      const b = plan.nodes[wall.b]!;
      return { label: 'Wall', polygon: footprintPolygon(wallFootprint(plan, wall)), center: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } };
    }
    case 'opening': {
      const o = plan.openings[hit.id];
      if (!o) return null;
      const { center, dir, normal, thickness } = openingFrame(plan, o);
      const along = scale(dir, o.width / 2);
      const across = scale(normal, thickness / 2);
      const polygon = [add(add(center, along), across), add(add(center, along), scale(across, -1)), add(add(center, scale(along, -1)), scale(across, -1)), add(add(center, scale(along, -1)), across)];
      return { label: o.kind === 'door' ? 'Door' : o.kind === 'window' ? 'Window' : 'Garage door', polygon, center: openingCenter(plan, o) };
    }
    case 'node': {
      const n = plan.nodes[hit.id];
      return n ? { label: 'Corner', polygon: [{ x: n.x, y: n.y }], center: { x: n.x, y: n.y } } : null;
    }
  }
}

const edges = (poly: readonly Vec2[]): [Vec2, Vec2][] =>
  poly.length === 1 ? [[poly[0]!, poly[0]!]] : poly.map((p, i) => [p, poly[(i + 1) % poly.length]!]);

function segmentsCross(a: Vec2, b: Vec2, c: Vec2, d: Vec2): boolean {
  const o = (p: Vec2, q: Vec2, r: Vec2) => Math.sign((q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x));
  return o(a, b, c) !== o(a, b, d) && o(c, d, a) !== o(c, d, b);
}

/** Closest pair of points between two outlines, and whether they overlap. */
function closest(a: readonly Vec2[], b: readonly Vec2[]): { from: Vec2; to: Vec2; overlap: boolean } {
  let best = { from: a[0]!, to: b[0]!, d: Infinity };
  let overlap = false;
  for (const [p, q] of edges(a)) {
    for (const [r, s] of edges(b)) {
      if (p !== q && r !== s && segmentsCross(p, q, r, s)) overlap = true;
      const candidates: [Vec2, Vec2][] = [
        [p, projectOnSegment(p, r, s).point],
        [q, projectOnSegment(q, r, s).point],
        [projectOnSegment(r, p, q).point, r],
        [projectOnSegment(s, p, q).point, s],
      ];
      for (const [from, to] of candidates) {
        const d = distance(from, to);
        if (d < best.d) best = { from, to, d };
      }
    }
  }
  if (a.length > 2 && pointInPolygon(b[0]!, a)) overlap = true;
  if (b.length > 2 && pointInPolygon(a[0]!, b)) overlap = true;
  return { from: best.from, to: best.to, overlap };
}

/** The distance between two shapes, SolidWorks-Measure style. */
export function measure(first: Shape, second: Shape): Measurement {
  const near = closest(first.polygon, second.polygon);
  return {
    from: near.from,
    to: near.to,
    gap: near.overlap ? 0 : distance(near.from, near.to),
    centers: distance(first.center, second.center),
    dx: second.center.x - first.center.x,
    dy: second.center.y - first.center.y,
  };
}
