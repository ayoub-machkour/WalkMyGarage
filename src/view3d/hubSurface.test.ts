import { describe, expect, it } from 'vitest';
import { emptyPlan } from '../model/defaults';
import { setWallSurface } from '../model/surfaces';
import { addWall } from '../model/walls';
import { hubSurface } from './Walls3D';

describe('junction filler finish', () => {
  // Three walls meet at (0, 0).
  let plan = emptyPlan();
  for (const to of [{ x: 4, y: 0 }, { x: -4, y: 0 }, { x: 0, y: 4 }]) plan = addWall(plan, { x: 0, y: 0 }, to).plan;
  const node = Object.values(plan.nodes).find((n) => n.x === 0 && n.y === 0)!;
  const walls = Object.values(plan.walls);

  it('follows the walls instead of the plan default', () => {
    for (const w of walls) plan = setWallSurface(plan, w.id, { material: 'brick', color: null });
    expect(hubSurface(plan, node.id)).toEqual({ material: 'brick', color: null });
  });

  it('takes the finish most of the meeting walls share', () => {
    plan = setWallSurface(plan, walls[0]!.id, { material: 'oak', color: null });
    expect(hubSurface(plan, node.id).material).toBe('brick');
  });
});
