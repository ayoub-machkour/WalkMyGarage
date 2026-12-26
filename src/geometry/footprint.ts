import { getNode, otherEnd, wallsAtNode } from '../model/queries';
import type { Id, Plan, Vec2, Wall } from '../model/types';
import { add, distance, lineIntersection, normalize, perp, scale, sub } from './vec';

/** Corner points of a wall's footprint; "left" is the +perp(a→b) side. */
export interface WallFootprint {
  readonly aLeft: Vec2;
  readonly bLeft: Vec2;
  readonly bRight: Vec2;
  readonly aRight: Vec2;
}

const MAX_MITER_RATIO = 4;

interface Spoke {
  wall: Wall;
  /** Unit direction pointing away from the node along the wall. */
  dir: Vec2;
  half: number;
  angle: number;
}

function spokesAt(plan: Plan, nodeId: Id): Spoke[] {
  const node = getNode(plan, nodeId);
  return wallsAtNode(plan, nodeId).map((wall) => {
    const far = getNode(plan, otherEnd(wall, nodeId));
    const dir = normalize(sub(far, node));
    return { wall, dir, half: wall.thickness / 2, angle: Math.atan2(dir.y, dir.x) };
  });
}

/** Neighbouring spoke reached by rotating from `self` in the given direction. */
function neighbour(spokes: Spoke[], self: Spoke, sign: 1 | -1): Spoke | null {
  let best: Spoke | null = null;
  let bestTurn = Infinity;
  for (const s of spokes) {
    if (s.wall.id === self.wall.id) continue;
    let turn = (s.angle - self.angle) * sign;
    while (turn <= 1e-9) turn += 2 * Math.PI;
    while (turn > 2 * Math.PI) turn -= 2 * Math.PI;
    if (turn < bestTurn) {
      bestTurn = turn;
      best = s;
    }
  }
  return best;
}

/**
 * Corner of wall `self` at `node` on side `sign` (+1 = +perp(dir) where dir points
 * away from the node). It is the intersection with the facing side of the
 * angularly adjacent wall, which produces mitres at corners and clean T-joints.
 */
function cornerAt(node: Vec2, spokes: Spoke[], self: Spoke, sign: 1 | -1): Vec2 {
  const offset = scale(perp(self.dir), sign * self.half);
  const own = add(node, offset);
  const other = neighbour(spokes, self, sign);
  if (!other) return own;
  const otherLine = add(node, scale(perp(other.dir), -sign * other.half));
  const hit = lineIntersection(own, self.dir, otherLine, other.dir);
  if (!hit) return own;
  const limit = MAX_MITER_RATIO * Math.max(self.half, other.half);
  return distance(hit, node) > limit ? own : hit;
}

export function wallFootprint(plan: Plan, wall: Wall): WallFootprint {
  const a = getNode(plan, wall.a);
  const b = getNode(plan, wall.b);
  const spokesA = spokesAt(plan, wall.a);
  const spokesB = spokesAt(plan, wall.b);
  const selfA = spokesA.find((s) => s.wall.id === wall.id)!;
  const selfB = spokesB.find((s) => s.wall.id === wall.id)!;
  // perp(dirB) = -perp(dirA), so side +1 at b is the physical right side.
  return {
    aLeft: cornerAt(a, spokesA, selfA, 1),
    aRight: cornerAt(a, spokesA, selfA, -1),
    bLeft: cornerAt(b, spokesB, selfB, -1),
    bRight: cornerAt(b, spokesB, selfB, 1),
  };
}

export function footprintPolygon(fp: WallFootprint): Vec2[] {
  return [fp.aLeft, fp.bLeft, fp.bRight, fp.aRight];
}

/** Convex hull (monotone chain); used to fill gaps where 3+ walls meet. */
export function convexHull(points: readonly Vec2[]): Vec2[] {
  const pts = [...points].sort((p, q) => p.x - q.x || p.y - q.y);
  if (pts.length < 3) return pts;
  const turn = (o: Vec2, p: Vec2, q: Vec2) => (p.x - o.x) * (q.y - o.y) - (p.y - o.y) * (q.x - o.x);
  const lower: Vec2[] = [];
  for (const p of pts) {
    while (lower.length >= 2 && turn(lower[lower.length - 2]!, lower[lower.length - 1]!, p) <= 0) lower.pop();
    lower.push(p);
  }
  const upper: Vec2[] = [];
  for (const p of [...pts].reverse()) {
    while (upper.length >= 2 && turn(upper[upper.length - 2]!, upper[upper.length - 1]!, p) <= 0) upper.pop();
    upper.push(p);
  }
  return [...lower.slice(0, -1), ...upper.slice(0, -1)];
}

export interface JunctionHub {
  nodeId: Id;
  polygon: Vec2[];
  /** Bottom and top of the filler: it follows the lowest bottom and the highest top of the walls meeting there. */
  base: number;
  height: number;
}

/** Filler polygons at nodes where three or more walls meet. */
export function junctionHubs(plan: Plan): JunctionHub[] {
  const hubs: JunctionHub[] = [];
  for (const node of Object.values(plan.nodes)) {
    const walls = wallsAtNode(plan, node.id);
    if (walls.length < 3) continue;
    const pts: Vec2[] = [node];
    for (const wall of walls) {
      const fp = wallFootprint(plan, wall);
      if (wall.a === node.id) pts.push(fp.aLeft, fp.aRight);
      else pts.push(fp.bLeft, fp.bRight);
    }
    // Only the height range every wall here shares gets filled, so a lifted wall is never tied to the ground by the corner.
    const base = Math.max(...walls.map((w) => w.elevation ?? 0));
    const height = Math.min(...walls.map((w) => (w.elevation ?? 0) + w.height));
    if (height > base + 1e-6) hubs.push({ nodeId: node.id, polygon: convexHull(pts), base, height });
  }
  return hubs;
}
