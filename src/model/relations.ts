import { add, dot, normalize, scale, sub } from '../geometry/vec';
import { lockedNodeIds } from './locks';
import { moveNodes } from './walls';
import { setWallLength } from './stretch';
import { getNode, getWall, wallDirection, wallEnds, wallLength } from './queries';
import type { Id, Plan, Vec2, Wall } from './types';

/** SolidWorks-style relations between two walls: the second one is changed to fit the first. */
export type Relation = 'parallel' | 'perpendicular' | 'equal' | 'collinear';

export const RELATIONS: { id: Relation; label: string; hint: string }[] = [
  { id: 'parallel', label: 'Parallel', hint: 'Turn the second wall to run in the same direction as the first' },
  { id: 'perpendicular', label: 'Perpendicular', hint: 'Turn the second wall to a right angle with the first' },
  { id: 'equal', label: 'Equal length', hint: 'Give the second wall the length of the first' },
  { id: 'collinear', label: 'Collinear', hint: 'Slide the second wall onto the line of the first' },
];

export interface RelationResult {
  plan: Plan;
  /** The wall that was changed, or null when nothing could be (both fixed, or already satisfied). */
  changed: Id | null;
  message: string | null;
}

const isFixed = (plan: Plan, id: Id, fixedNodes: Set<Id>): boolean => {
  const w = getWall(plan, id);
  return fixedNodes.has(w.a) || fixedNodes.has(w.b);
};

/** Angle in degrees between two walls, 0 to 90 (the acute angle between their lines). */
export function angleBetween(plan: Plan, first: Id, second: Id): number {
  const d1 = wallDirection(plan, getWall(plan, first));
  const d2 = wallDirection(plan, getWall(plan, second));
  const cos = Math.min(1, Math.abs(dot(d1, d2)));
  return (Math.acos(cos) * 180) / Math.PI;
}

/**
 * Point wall `id` along `dir`, keeping its length. A corner shared with the reference wall stays
 * where it is (so the reference never moves); a free wall turns around its midpoint.
 */
function aim(plan: Plan, id: Id, dir: Vec2, reference: Wall): Plan {
  const wall = getWall(plan, id);
  const { a, b } = wallEnds(plan, wall);
  const len = wallLength(plan, wall);
  const current = wallDirection(plan, wall);
  // Keep the wall pointing the same general way, so it turns by the least angle.
  const d = dot(current, dir) >= 0 ? dir : scale(dir, -1);
  const shared = [a, b].find((n) => n.id === reference.a || n.id === reference.b);
  if (shared) {
    const free = shared.id === a.id ? b : a;
    const sign = shared.id === a.id ? 1 : -1;
    return moveNodes(plan, [free.id], sub(add(shared, scale(d, sign * len)), free));
  }
  const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  const na = sub(mid, scale(d, len / 2));
  const nb = add(mid, scale(d, len / 2));
  return moveNodes(moveNodes(plan, [a.id], sub(na, a)), [b.id], sub(nb, b));
}

function project(point: Vec2, origin: Vec2, dir: Vec2): Vec2 {
  return add(origin, scale(dir, dot(sub(point, origin), dir)));
}

/**
 * Apply `relation` so that `second` conforms to `first`. When `second` touches a fixed wall,
 * `first` is changed instead; when both do, nothing changes.
 */
export function applyRelation(plan: Plan, relation: Relation, first: Id, second: Id): RelationResult {
  const fixed = lockedNodeIds(plan);
  let ref = first;
  let mover = second;
  if (isFixed(plan, mover, fixed)) [ref, mover] = [mover, ref];
  if (isFixed(plan, mover, fixed)) return { plan, changed: null, message: 'Both walls are fixed. Unfix one to apply a relation.' };

  const refWall = getWall(plan, ref);
  const dir = wallDirection(plan, refWall);
  let next: Plan = plan;
  switch (relation) {
    case 'parallel':
      next = aim(plan, mover, dir, refWall);
      break;
    case 'perpendicular':
      next = aim(plan, mover, { x: -dir.y, y: dir.x }, refWall);
      break;
    case 'equal':
      {
        // The end shared with the reference wall stays fixed.
        const m = getWall(plan, mover);
        next = setWallLength(plan, mover, wallLength(plan, refWall), m.b === refWall.a || m.b === refWall.b ? 'b' : 'a');
      }
      break;
    case 'collinear': {
      const origin = getNode(plan, refWall.a);
      const { a, b } = wallEnds(plan, getWall(plan, mover));
      const toLine = (p: Vec2) => sub(project(p, origin, normalize(dir)), p);
      next = moveNodes(moveNodes(plan, [a.id], toLine(a)), [b.id], toLine(b));
      break;
    }
  }
  if (next === plan) return { plan, changed: null, message: 'That relation could not be applied here.' };
  return { plan: next, changed: mover, message: mover === second ? null : 'The second wall is fixed, so the first one was changed.' };
}
