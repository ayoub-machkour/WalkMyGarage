import { add, dot, normalize, scale, sub } from '../geometry/vec';
import { keepLocks } from './locks';
import { openingCenter, offsetOf, reclampOpenings } from './openings';
import { connectedNodes, getWall, wallEnds, wallLength } from './queries';
import type { Id, Item, Opening, Plan, PlanNode, Vec2 } from './types';

const PLANE_TOLERANCE = 1e-6;

/**
 * AutoCAD-style STRETCH: every node of the same connected structure that lies on
 * or beyond the plane through `pivot` (normal `axis`) moves by `axis · delta`.
 * Walls entirely beyond the plane translate; walls crossing it stretch, so
 * perpendicular corners stay square. Openings keep their world position on the
 * fixed side and travel with the moved side, and so do items.
 */
export function stretch(plan: Plan, pivotNodeId: Id, axis: Vec2, delta: number): Plan {
  const pivot = plan.nodes[pivotNodeId];
  if (!pivot || Math.abs(delta) < 1e-12) return plan;
  const dir = normalize(axis);
  const shift = scale(dir, delta);
  const scope = connectedNodes(plan, pivotNodeId);
  const beyond = (p: Vec2) => dot(sub(p, pivot), dir) >= -PLANE_TOLERANCE;

  const moved = new Set<Id>();
  const nodes: Record<Id, PlanNode> = { ...plan.nodes };
  for (const id of scope) {
    const node = plan.nodes[id]!;
    if (beyond(node)) {
      nodes[id] = { ...node, x: node.x + shift.x, y: node.y + shift.y };
      moved.add(id);
    }
  }

  // Remember where openings are before nodes move.
  const targets = new Map<Id, Vec2>();
  for (const o of Object.values(plan.openings)) {
    const wall = getWall(plan, o.wallId);
    const aMoved = moved.has(wall.a);
    const bMoved = moved.has(wall.b);
    if (aMoved === bMoved) continue; // wall translated or untouched: offset unchanged
    const center = openingCenter(plan, o);
    targets.set(o.id, beyond(center) ? add(center, shift) : center);
  }

  // Items (columns, furniture) beyond the plane travel with the structure.
  const items: Record<Id, Item> = { ...plan.items };
  for (const item of Object.values(plan.items)) {
    if (beyond(item)) items[item.id] = { ...item, x: item.x + shift.x, y: item.y + shift.y };
  }

  const next: Plan = { ...plan, nodes, items };
  const openings: Record<Id, Opening> = { ...plan.openings };
  for (const [id, target] of targets) {
    const o = openings[id]!;
    openings[id] = { ...o, offset: offsetOf(next, o.wallId, target) };
  }
  return keepLocks(plan, reclampOpenings({ ...next, openings }));
}

/**
 * Set a wall's length exactly. `fixed` names the end that stays put; the other
 * end (and everything beyond it) stretches along the wall axis.
 */
export function setWallLength(plan: Plan, wallId: Id, length: number, fixed: 'a' | 'b' = 'a'): Plan {
  if (!(length > 0.05)) return plan;
  const wall = getWall(plan, wallId);
  const { a, b } = wallEnds(plan, wall);
  const delta = length - wallLength(plan, wall);
  const [from, to] = fixed === 'a' ? [a, b] : [b, a];
  return stretch(plan, to.id, sub(to, from), delta);
}
