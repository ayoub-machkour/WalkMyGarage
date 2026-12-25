import { isSolid } from '../catalog/catalog';
import { itemCorners } from '../model/items';
import type { Plan, Vec2 } from '../model/types';
import { findRooms } from './rooms';
import { wallPieces } from './wallPieces';
import { add, centroid, distance, normalize, pointInPolygon, projectOnSegment, scale, sub } from './vec';

/** Body radius of the walker, in metres (shoulder width about 44 cm). */
export const WALK_RADIUS = 0.22;
/** Longest single step of a move; longer moves are split so nothing is walked through. */
const MAX_STEP = 0.1;
/** Wall parts that stop a person: higher than a step, starting below head height. */
const STEP_HEIGHT = 0.25;
const HEAD_HEIGHT = 1.8;
/** Wall-mounted items (TVs, mirrors, AC units) above this are walked under. */
const MAX_ELEVATION = 1.0;

/** A convex plan polygon with its bounding box, for quick rejection. */
export interface Obstacle {
  readonly polygon: readonly Vec2[];
  readonly minX: number;
  readonly maxX: number;
  readonly minY: number;
  readonly maxY: number;
}

function obstacle(polygon: readonly Vec2[]): Obstacle {
  const xs = polygon.map((p) => p.x);
  const ys = polygon.map((p) => p.y);
  return { polygon, minX: Math.min(...xs), maxX: Math.max(...xs), minY: Math.min(...ys), maxY: Math.max(...ys) };
}

/**
 * Everything a person bumps into: wall parts (doors and the shutter are gaps, windows
 * keep their sill wall), and solid objects standing on the floor.
 */
export function walkObstacles(plan: Plan): Obstacle[] {
  const found: Obstacle[] = [];
  for (const wall of Object.values(plan.walls)) {
    for (const piece of wallPieces(plan, wall)) {
      if (piece.z1 > STEP_HEIGHT && piece.z0 < HEAD_HEIGHT) found.push(obstacle(piece.polygon));
    }
  }
  for (const item of Object.values(plan.items)) {
    if (isSolid(item.type) && item.elevation < MAX_ELEVATION) found.push(obstacle(itemCorners(item)));
  }
  return found;
}

/** Move a point out of a convex polygon, and at least `radius` away from its boundary. */
function pushOut(p: Vec2, ob: Obstacle, radius: number): Vec2 {
  if (p.x < ob.minX - radius || p.x > ob.maxX + radius || p.y < ob.minY - radius || p.y > ob.maxY + radius) return p;
  const poly = ob.polygon;
  let nearest = Infinity;
  let closest = poly[0]!;
  for (let i = 0; i < poly.length; i++) {
    const c = projectOnSegment(p, poly[i]!, poly[(i + 1) % poly.length]!).point;
    const d = distance(p, c);
    if (d < nearest) {
      nearest = d;
      closest = c;
    }
  }
  const inside = pointInPolygon(p, poly);
  if (!inside && nearest >= radius) return p;
  // Right on the boundary the direction is unknown: leave away from the middle.
  const away = nearest < 1e-9 ? normalize(sub(p, centroid(poly))) : normalize(inside ? sub(closest, p) : sub(p, closest));
  return add(closest, scale(away, radius));
}

/**
 * Where a walker standing at `from` ends up trying to reach `to`: it slides along walls and
 * furniture instead of stopping dead, and cannot pass through them even in one long step.
 */
export function resolveMove(obstacles: readonly Obstacle[], from: Vec2, to: Vec2, radius = WALK_RADIUS): Vec2 {
  const steps = Math.max(1, Math.ceil(distance(from, to) / MAX_STEP));
  const step = scale(sub(to, from), 1 / steps);
  let p = from;
  for (let k = 1; k <= steps; k++) {
    let next = add(p, step);
    // A corner can push the walker into the next obstacle: a few passes settle it.
    for (let pass = 0; pass < 3; pass++) for (const ob of obstacles) next = pushOut(next, ob, radius);
    p = next;
  }
  return p;
}

/** Whether a person of this radius can stand at the point without touching anything. */
export function isFree(obstacles: readonly Obstacle[], p: Vec2, radius = WALK_RADIUS): boolean {
  const q = resolveMove(obstacles, p, p, radius);
  return Math.abs(q.x - p.x) < 1e-9 && Math.abs(q.y - p.y) < 1e-9;
}

export interface WalkStart {
  x: number;
  y: number;
  /** Looking direction: 0 faces north (up the plan), turning clockwise seen from above. */
  yaw: number;
}

/** Start in the middle of the biggest room (or of the plan), on a free spot, facing north. */
export function walkStart(plan: Plan): WalkStart {
  const biggest = findRooms(plan).sort((a, b) => b.area - a.area)[0];
  const nodes = Object.values(plan.nodes);
  const centre = biggest
    ? biggest.center
    : nodes.length
      ? { x: nodes.reduce((s, n) => s + n.x, 0) / nodes.length, y: nodes.reduce((s, n) => s + n.y, 0) / nodes.length }
      : { x: 0, y: 0 };
  const free = resolveMove(walkObstacles(plan), centre, centre);
  return { x: free.x, y: free.y, yaw: 0 };
}
