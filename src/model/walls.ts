import { keepLocks } from './locks';
import { add, cross, distance, dot, scale, sub } from '../geometry/vec';
import { newId } from './ids';
import { offsetOf, reclampOpenings } from './openings';
import { findNodeNear, findWallNear, getNode, getWall, wallEnds, wallsAtNode } from './queries';
import type { Id, Opening, Plan, PlanNode, Vec2, Wall } from './types';

/** Points closer than this are treated as the same corner. */
export const MERGE_TOLERANCE = 0.02;

export function addNode(plan: Plan, p: Vec2, id: Id = newId('n')): { plan: Plan; nodeId: Id } {
  const node: PlanNode = { id, x: p.x, y: p.y };
  return { plan: { ...plan, nodes: { ...plan.nodes, [id]: node } }, nodeId: id };
}

/** Split a wall at a point on it; openings stay where they are in the world. */
export function splitWall(plan: Plan, wallId: Id, point: Vec2): { plan: Plan; nodeId: Id } {
  const wall = getWall(plan, wallId);
  const at = offsetOf(plan, wallId, point);
  const added = addNode(plan, point);
  const second: Wall = { ...wall, id: newId('w'), a: added.nodeId, b: wall.b };
  const first: Wall = { ...wall, b: added.nodeId };
  const openings: Record<Id, Opening> = { ...added.plan.openings };
  for (const o of Object.values(plan.openings)) {
    if (o.wallId === wallId && o.offset > at) {
      openings[o.id] = { ...o, wallId: second.id, offset: o.offset - at };
    }
  }
  const next: Plan = {
    ...added.plan,
    walls: { ...added.plan.walls, [first.id]: first, [second.id]: second },
    openings,
  };
  return { plan: reclampOpenings(next), nodeId: added.nodeId };
}

/** Find or create the node at p: reuse a corner, split a wall, or add a free node. */
export function resolvePoint(plan: Plan, p: Vec2, tolerance = MERGE_TOLERANCE): { plan: Plan; nodeId: Id } {
  const node = findNodeNear(plan, p, tolerance);
  if (node) return { plan, nodeId: node.id };
  const hit = findWallNear(plan, p, tolerance);
  if (hit && hit.distance <= tolerance) return splitWall(plan, hit.wall.id, hit.point);
  return addNode(plan, p);
}

function wallBetween(plan: Plan, n1: Id, n2: Id): Wall | undefined {
  return Object.values(plan.walls).find(
    (w) => (w.a === n1 && w.b === n2) || (w.a === n2 && w.b === n1),
  );
}

/** Interior crossing point of segments p1p2 and q1q2 (excluding endpoints). */
function segmentCrossing(p1: Vec2, p2: Vec2, q1: Vec2, q2: Vec2): Vec2 | null {
  const d = sub(p2, p1);
  const e = sub(q2, q1);
  const denom = cross(d, e);
  if (Math.abs(denom) < 1e-12) return null;
  const t = cross(sub(q1, p1), e) / denom;
  const s = cross(sub(q1, p1), d) / denom;
  const margin = 1e-6;
  if (t <= margin || t >= 1 - margin || s <= margin || s >= 1 - margin) return null;
  return add(p1, scale(d, t));
}

export interface WallOptions {
  thickness?: number;
  height?: number;
}

/**
 * Add a wall between two points. Endpoints snap to existing corners or split
 * existing walls, and crossings with other walls become shared corners so the
 * plan stays a clean planar graph (needed for room detection).
 */
export function addWall(
  plan: Plan,
  p1: Vec2,
  p2: Vec2,
  options: WallOptions = {},
): { plan: Plan; wallIds: Id[] } {
  if (distance(p1, p2) < MERGE_TOLERANCE) return { plan, wallIds: [] };
  const thickness = options.thickness ?? plan.settings.defaultWallThickness;
  const height = options.height ?? plan.settings.defaultWallHeight;

  let current = plan;
  const start = resolvePoint(current, p1);
  current = start.plan;
  const end = resolvePoint(current, p2);
  current = end.plan;

  const a = getNode(current, start.nodeId);
  const b = getNode(current, end.nodeId);
  const stops: { t: number; nodeId: Id }[] = [];
  for (const wall of Object.values(current.walls)) {
    const ends = wallEnds(current, wall);
    const hit = segmentCrossing(a, b, ends.a, ends.b);
    if (!hit) continue;
    const split = splitWall(current, wall.id, hit);
    current = split.plan;
    stops.push({ t: dot(sub(hit, a), sub(b, a)), nodeId: split.nodeId });
  }
  stops.sort((m, n) => m.t - n.t);
  const chain = [start.nodeId, ...stops.map((s) => s.nodeId), end.nodeId];

  const wallIds: Id[] = [];
  const walls: Record<Id, Wall> = { ...current.walls };
  for (let i = 0; i < chain.length - 1; i++) {
    const from = chain[i]!;
    const to = chain[i + 1]!;
    if (from === to || wallBetween(current, from, to)) continue;
    const wall: Wall = { id: newId('w'), a: from, b: to, thickness, height };
    walls[wall.id] = wall;
    wallIds.push(wall.id);
  }
  return { plan: { ...current, walls }, wallIds };
}

export function moveNode(plan: Plan, nodeId: Id, p: Vec2): Plan {
  const node = getNode(plan, nodeId);
  return keepLocks(plan, reclampOpenings({ ...plan, nodes: { ...plan.nodes, [nodeId]: { ...node, x: p.x, y: p.y } } }));
}

export function moveNodes(plan: Plan, nodeIds: Iterable<Id>, delta: Vec2): Plan {
  const nodes: Record<Id, PlanNode> = { ...plan.nodes };
  for (const id of nodeIds) {
    const node = nodes[id];
    if (node) nodes[id] = { ...node, x: node.x + delta.x, y: node.y + delta.y };
  }
  return keepLocks(plan, reclampOpenings({ ...plan, nodes }));
}

/** Replace node `from` by node `into`, dropping walls that collapse or duplicate. */
export function mergeNodes(plan: Plan, from: Id, into: Id): Plan {
  if (from === into) return plan;
  const walls: Record<Id, Wall> = {};
  const removed = new Set<Id>();
  for (const wall of Object.values(plan.walls)) {
    const next: Wall = {
      ...wall,
      a: wall.a === from ? into : wall.a,
      b: wall.b === from ? into : wall.b,
    };
    const duplicate = Object.values(walls).some(
      (w) => (w.a === next.a && w.b === next.b) || (w.a === next.b && w.b === next.a),
    );
    if (next.a === next.b || duplicate) removed.add(wall.id);
    else walls[wall.id] = next;
  }
  const { [from]: _gone, ...nodes } = plan.nodes;
  const openings = Object.fromEntries(
    Object.entries(plan.openings).filter(([, o]) => !removed.has(o.wallId)),
  );
  return keepLocks(plan, reclampOpenings({ ...plan, nodes, walls, openings }));
}

/** Merge a node into any other node sitting on top of it. */
export function mergeIfOverlapping(plan: Plan, nodeId: Id, tolerance = MERGE_TOLERANCE): Plan {
  const node = getNode(plan, nodeId);
  const others = { ...plan, nodes: Object.fromEntries(Object.entries(plan.nodes).filter(([id]) => id !== nodeId)) };
  const target = findNodeNear(others, node, tolerance);
  return target ? mergeNodes(plan, nodeId, target.id) : plan;
}

function dropOrphanNodes(plan: Plan): Plan {
  const used = new Set<Id>();
  for (const w of Object.values(plan.walls)) {
    used.add(w.a);
    used.add(w.b);
  }
  const nodes = Object.fromEntries(Object.entries(plan.nodes).filter(([id]) => used.has(id)));
  return { ...plan, nodes };
}

export function deleteWall(plan: Plan, wallId: Id): Plan {
  if (!plan.walls[wallId] || plan.walls[wallId]!.locked) return plan;
  const { [wallId]: _gone, ...walls } = plan.walls;
  const openings = Object.fromEntries(Object.entries(plan.openings).filter(([, o]) => o.wallId !== wallId));
  return dropOrphanNodes({ ...plan, walls, openings });
}

/** Least wall left above a raised bottom, and the highest the bottom can be lifted. */
const MIN_BAND = 0.3;
const MAX_RAISE = 19.7;

export type WallPatch = Partial<Pick<Wall, 'thickness' | 'height' | 'elevation'>>;

export function updateWall(plan: Plan, wallId: Id, patch: WallPatch): Plan {
  const wall = getWall(plan, wallId);
  if (wall.locked) return plan;
  const thickness = Math.max(0.05, Math.min(2, patch.thickness ?? wall.thickness));
  let height = Math.max(0.3, Math.min(20, patch.height ?? wall.height));
  // The bottom is raised from the floor and the top stays at `height`. Raising the bottom to
  // (or past) the top lifts the top just enough to keep a band of wall; lowering the top
  // below the bottom brings the bottom down instead.
  let raised = Math.max(0, Math.min(MAX_RAISE, patch.elevation ?? wall.elevation ?? 0));
  if (raised + MIN_BAND > height) {
    if (patch.height !== undefined && patch.elevation === undefined) raised = Math.max(0, height - MIN_BAND);
    else height = Math.min(20, raised + MIN_BAND);
  }
  const { elevation: _old, ...rest } = wall;
  const walls = { ...plan.walls, [wallId]: { ...rest, thickness, height, ...(raised > 0 ? { elevation: raised } : {}) } };
  const openings: Record<Id, Opening> = {};
  for (const o of Object.values(plan.openings)) {
    if (o.wallId !== wallId) openings[o.id] = o;
    else {
      const h = Math.min(o.height, height - 0.05);
      openings[o.id] = { ...o, height: h, sill: Math.min(o.sill, height - h) };
    }
  }
  return { ...plan, walls, openings };
}

export function nodeDegree(plan: Plan, nodeId: Id): number {
  return wallsAtNode(plan, nodeId).length;
}
