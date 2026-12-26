import { openingsOnWall, wallEnds } from '../model/queries';
import type { Opening, Plan, Vec2, Wall } from '../model/types';
import { wallFootprint } from './footprint';
import { add, dot, normalize, perp, scale, sub } from './vec';

/** A vertical prism: a plan polygon extruded between two heights. */
export interface Prism {
  readonly polygon: readonly Vec2[];
  readonly z0: number;
  readonly z1: number;
}

/**
 * Break a wall into solid prisms around its openings: full-height pieces between
 * openings, plus the parts below each sill and above each head. Mitred ends are
 * preserved because each side line is clipped to its own extent.
 */
export function wallPieces(plan: Plan, wall: Wall): Prism[] {
  const { a, b } = wallEnds(plan, wall);
  const fp = wallFootprint(plan, wall);
  const u = normalize(sub(b, a));
  const n = perp(u);
  const half = wall.thickness / 2;
  const along = (p: Vec2) => dot(sub(p, a), u);
  const left = { from: along(fp.aLeft), to: along(fp.bLeft), base: add(a, scale(n, half)) };
  const right = { from: along(fp.aRight), to: along(fp.bRight), base: add(a, scale(n, -half)) };
  const at = (side: typeof left, s: number) => add(side.base, scale(u, Math.min(side.to, Math.max(side.from, s))));

  const slab = (s0: number, s1: number, z0: number, z1: number): Prism => ({
    polygon: [at(left, s0), at(left, s1), at(right, s1), at(right, s0)],
    z0,
    z1,
  });

  const base = wall.elevation ?? 0;
  const top = base + wall.height;
  const start = Math.min(left.from, right.from);
  const end = Math.max(left.to, right.to);
  const pieces: Prism[] = [];
  let cursor = start;
  for (const o of openingsOnWall(plan, wall.id)) {
    const s0 = o.offset - o.width / 2;
    const s1 = o.offset + o.width / 2;
    if (s0 > cursor) pieces.push(slab(cursor, s0, base, top));
    if (o.sill > base) pieces.push(slab(s0, s1, base, o.sill));
    const head = o.sill + o.height;
    if (head < top) pieces.push(slab(s0, s1, Math.max(head, base), top));
    cursor = Math.max(cursor, s1);
  }
  if (end > cursor) pieces.push(slab(cursor, end, base, top));
  return pieces;
}

/** Plan-space frame of an opening, for placing door leaves and glass in 3D. */
export function openingFrame(plan: Plan, opening: Opening): { center: Vec2; dir: Vec2; normal: Vec2; thickness: number } {
  const wall = plan.walls[opening.wallId]!;
  const { a, b } = wallEnds(plan, wall);
  const dir = normalize(sub(b, a));
  return { center: add(a, scale(dir, opening.offset)), dir, normal: perp(dir), thickness: wall.thickness };
}
