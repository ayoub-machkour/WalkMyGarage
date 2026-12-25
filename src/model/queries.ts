import { distance, normalize, projectOnSegment, sub } from '../geometry/vec';
import type { Id, Opening, Plan, PlanNode, Vec2, Wall } from './types';

export function getNode(plan: Plan, id: Id): PlanNode {
  const node = plan.nodes[id];
  if (!node) throw new Error(`Unknown node ${id}`);
  return node;
}

export function getWall(plan: Plan, id: Id): Wall {
  const wall = plan.walls[id];
  if (!wall) throw new Error(`Unknown wall ${id}`);
  return wall;
}

export function wallEnds(plan: Plan, wall: Wall): { a: PlanNode; b: PlanNode } {
  return { a: getNode(plan, wall.a), b: getNode(plan, wall.b) };
}

export function wallLength(plan: Plan, wall: Wall): number {
  const { a, b } = wallEnds(plan, wall);
  return distance(a, b);
}

/** Unit vector from the wall's start node to its end node. */
export function wallDirection(plan: Plan, wall: Wall): Vec2 {
  const { a, b } = wallEnds(plan, wall);
  return normalize(sub(b, a));
}

export function wallsAtNode(plan: Plan, nodeId: Id): Wall[] {
  return Object.values(plan.walls).filter((w) => w.a === nodeId || w.b === nodeId);
}

export function openingsOnWall(plan: Plan, wallId: Id): Opening[] {
  return Object.values(plan.openings)
    .filter((o) => o.wallId === wallId)
    .sort((p, q) => p.offset - q.offset);
}

export function otherEnd(wall: Wall, nodeId: Id): Id {
  return wall.a === nodeId ? wall.b : wall.a;
}

export function findNodeNear(plan: Plan, p: Vec2, radius: number): PlanNode | null {
  let best: PlanNode | null = null;
  let bestDist = radius;
  for (const node of Object.values(plan.nodes)) {
    const d = distance(node, p);
    if (d <= bestDist) {
      best = node;
      bestDist = d;
    }
  }
  return best;
}

export interface WallHit {
  wall: Wall;
  point: Vec2;
  /** Distance along the wall from its start node. */
  offset: number;
  distance: number;
}

/** Nearest wall centreline within `radius` of p (optionally ignoring some walls). */
export function findWallNear(
  plan: Plan,
  p: Vec2,
  radius: number,
  ignore: ReadonlySet<Id> = new Set(),
): WallHit | null {
  let best: WallHit | null = null;
  for (const wall of Object.values(plan.walls)) {
    if (ignore.has(wall.id)) continue;
    const { a, b } = wallEnds(plan, wall);
    const { point, t } = projectOnSegment(p, a, b);
    const d = distance(point, p);
    const reach = Math.max(radius, wall.thickness / 2);
    if (d <= reach && (!best || d < best.distance)) {
      best = { wall, point, offset: t * distance(a, b), distance: d };
    }
  }
  return best;
}

/** Ids of all nodes reachable from `start` through walls. */
export function connectedNodes(plan: Plan, start: Id): Set<Id> {
  const seen = new Set<Id>([start]);
  const stack = [start];
  while (stack.length) {
    const id = stack.pop()!;
    for (const wall of wallsAtNode(plan, id)) {
      const next = otherEnd(wall, id);
      if (!seen.has(next)) {
        seen.add(next);
        stack.push(next);
      }
    }
  }
  return seen;
}
