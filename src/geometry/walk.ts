import { isSolid } from '../catalog/catalog';
import { croppedCorners } from '../model/crop';
import { wallEnds } from '../model/queries';
import type { Opening, Plan, Vec2 } from '../model/types';
import { findRooms } from './rooms';
import { openingFrame, wallPieces } from './wallPieces';
import { add, centroid, distance, dot, normalize, pointInPolygon, projectOnSegment, scale, sub } from './vec';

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
    // A wall made only to hold a door is not drawn, so there is nothing to bump into.
    if (wall.stub && !wall.stubShown) continue;
    for (const piece of wallPieces(plan, wall)) {
      if (piece.z1 > STEP_HEIGHT && piece.z0 < HEAD_HEIGHT) found.push(obstacle(piece.polygon));
    }
  }
  for (const item of Object.values(plan.items)) {
    if (isSolid(item.type) && item.elevation < MAX_ELEVATION) found.push(obstacle(croppedCorners(item)));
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

/** How far inside the entrance the walker starts when there is no free spot outside. */
const ENTRANCE_DEPTH = 1.3;
/** The terrace search: how far out from the façade and how far to each side, with its step. */
const TERRACE_DEPTHS = { from: 1.2, to: 5, step: 0.3 };
const TERRACE_SIDE = { max: 4, step: 0.25 };
/** Elbow room wanted around the walker, tried from roomy to tight. */
const TERRACE_CLEARANCES = [0.8, 0.6, 0.45, WALK_RADIUS];

/**
 * The street entrance: on the wall with the most garage-door width (or, without garage doors,
 * door width), the opening nearest the middle of that wall.
 */
export function frontEntrance(plan: Plan): Opening | null {
  const all = Object.values(plan.openings).filter((o) => o.kind === 'shutter' || o.kind === 'door');
  const kind = all.some((o) => o.kind === 'shutter') ? 'shutter' : 'door';
  const byWall = new Map<string, Opening[]>();
  for (const o of all.filter((o) => o.kind === kind)) byWall.set(o.wallId, [...(byWall.get(o.wallId) ?? []), o]);
  let best: Opening[] = [];
  let bestWidth = 0;
  for (const list of byWall.values()) {
    const width = list.reduce((sum, o) => sum + o.width, 0);
    if (width > bestWidth) [best, bestWidth] = [list, width];
  }
  if (best.length === 0) return null;
  const wall = plan.walls[best[0]!.wallId]!;
  const { a, b } = wallEnds(plan, wall);
  const middle = distance(a, b) / 2;
  return best.sort((p, q) => Math.abs(p.offset - middle) - Math.abs(q.offset - middle))[0]!;
}

/**
 * The spot outside the front entrance with the most room around it: close to the door,
 * clear of tables and chairs, so a first-person walk never starts wedged between furniture.
 */
function terraceSpot(plan: Plan, center: Vec2, dir: Vec2, outward: Vec2): Vec2 | null {
  const obstacles = walkObstacles(plan);
  for (const clearance of TERRACE_CLEARANCES) {
    let best: { p: Vec2; cost: number } | null = null;
    for (let depth = TERRACE_DEPTHS.from; depth <= TERRACE_DEPTHS.to + 1e-9; depth += TERRACE_DEPTHS.step) {
      for (let side = 0; side <= TERRACE_SIDE.max + 1e-9; side += TERRACE_SIDE.step) {
        for (const sign of side === 0 ? [1] : [1, -1]) {
          const p = add(add(center, scale(outward, depth)), scale(dir, side * sign));
          if (!isFree(obstacles, p, clearance)) continue;
          const cost = (depth - TERRACE_DEPTHS.from) + side * 0.6;
          if (!best || cost < best.cost) best = { p, cost };
        }
      }
    }
    if (best) return best.p;
  }
  return null;
}

/**
 * Start on the terrace, just outside the front entrance, facing the building (the walker
 * then walks in through the door); without an entrance, in the middle of the biggest room.
 * Always on a free spot.
 */
export function walkStart(plan: Plan): WalkStart {
  const nodes = Object.values(plan.nodes);
  const middle = nodes.length
    ? { x: nodes.reduce((s, n) => s + n.x, 0) / nodes.length, y: nodes.reduce((s, n) => s + n.y, 0) / nodes.length }
    : { x: 0, y: 0 };
  const entrance = frontEntrance(plan);
  if (entrance) {
    const { center, dir, normal } = openingFrame(plan, entrance);
    const inward = dot(normal, sub(middle, center)) >= 0 ? normal : scale(normal, -1);
    const yaw = Math.atan2(inward.x, -inward.y);
    const outside = terraceSpot(plan, center, dir, scale(inward, -1));
    if (outside) return { x: outside.x, y: outside.y, yaw };
    const at = add(center, scale(inward, ENTRANCE_DEPTH));
    const free = resolveMove(walkObstacles(plan), at, at);
    return { x: free.x, y: free.y, yaw };
  }
  const biggest = findRooms(plan).sort((a, b) => b.area - a.area)[0];
  const centre = biggest ? biggest.center : middle;
  const free = resolveMove(walkObstacles(plan), centre, centre);
  return { x: free.x, y: free.y, yaw: 0 };
}
