import { dot } from '../geometry/vec';
import { updateOpening } from './openings';
import { getWall, wallDirection } from './queries';
import { moveNodes } from './walls';
import type { Id, Plan, Vec2 } from './types';

/** Arrow key step in metres: 1 cm, or 10 cm while Shift is held. */
export const NUDGE_FINE = 0.01;
export const NUDGE_COARSE = 0.1;

/** Slide walls by `delta`: their end points move, so connected walls stretch like when dragging a corner. */
export function nudgeWalls(plan: Plan, wallIds: readonly Id[], delta: Vec2): Plan {
  const nodes = new Set<Id>();
  for (const id of wallIds) {
    const wall = plan.walls[id];
    if (wall) {
      nodes.add(wall.a);
      nodes.add(wall.b);
    }
  }
  return moveNodes(plan, nodes, delta);
}

/** Slide an opening along its wall by the part of `delta` that follows the wall. */
export function nudgeOpening(plan: Plan, id: Id, delta: Vec2): Plan {
  const opening = plan.openings[id];
  if (!opening) return plan;
  const along = dot(delta, wallDirection(plan, getWall(plan, opening.wallId)));
  return updateOpening(plan, id, { offset: opening.offset + along });
}
