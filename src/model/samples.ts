import { emptyPlan } from './defaults';
import { addOpening } from './openings';
import { findWallNear } from './queries';
import type { Plan, Vec2 } from './types';
import { addWall } from './walls';

function wallAt(plan: Plan, p: Vec2) {
  const hit = findWallNear(plan, p, 0.05);
  if (!hit) throw new Error('sample: no wall at point');
  return hit;
}

/** A small two-room starter plan so the 3D view is never empty on first launch. */
export function samplePlan(): Plan {
  const outline: Vec2[] = [
    { x: 0, y: 0 },
    { x: 9, y: 0 },
    { x: 9, y: 7 },
    { x: 0, y: 7 },
  ];
  let plan = emptyPlan('Starter plan');
  for (let i = 0; i < outline.length; i++) {
    plan = addWall(plan, outline[i]!, outline[(i + 1) % outline.length]!).plan;
  }
  plan = addWall(plan, { x: 5.5, y: 0 }, { x: 5.5, y: 7 }, { thickness: 0.12 }).plan;

  const front = wallAt(plan, { x: 2.5, y: 7 });
  plan = addOpening(plan, front.wall.id, 'door', front.offset);
  const side = wallAt(plan, { x: 0, y: 3.5 });
  plan = addOpening(plan, side.wall.id, 'window', side.offset);
  const back = wallAt(plan, { x: 7.2, y: 0 });
  plan = addOpening(plan, back.wall.id, 'window', back.offset);
  const partition = wallAt(plan, { x: 5.5, y: 5.5 });
  plan = addOpening(plan, partition.wall.id, 'door', partition.offset);
  return plan;
}
