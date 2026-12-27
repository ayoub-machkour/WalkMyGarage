import { describe, expect, it } from 'vitest';
import { emptyPlan } from './defaults';
import { addOpening } from './openings';
import { nudgeOpening, nudgeWalls } from './nudge';
import { addWall } from './walls';

function room() {
  const first = addWall(emptyPlan(), { x: 0, y: 0 }, { x: 4, y: 0 });
  return { plan: first.plan, wallId: first.wallIds[0]! };
}

describe('nudge', () => {
  it('moves both ends of a wall', () => {
    const { plan, wallId } = room();
    const next = nudgeWalls(plan, [wallId], { x: 0.01, y: 0 });
    const wall = next.walls[wallId]!;
    expect(next.nodes[wall.a]!.x).toBeCloseTo(0.01, 6);
    expect(next.nodes[wall.b]!.x).toBeCloseTo(4.01, 6);
  });

  it('slides a door along its wall and ignores the sideways part', () => {
    const { plan, wallId } = room();
    const withDoor = addOpening(plan, wallId, 'door', 2, 'door-1');
    const moved = nudgeOpening(withDoor, 'door-1', { x: 0.01, y: 0.1 });
    expect(moved.openings['door-1']!.offset).toBeCloseTo(2.01, 6);
    const back = nudgeOpening(moved, 'door-1', { x: -0.1, y: 0 });
    expect(back.openings['door-1']!.offset).toBeCloseTo(1.91, 6);
  });
});
