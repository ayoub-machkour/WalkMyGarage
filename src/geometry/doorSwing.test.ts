import { describe, expect, it } from 'vitest';
import { addOpening, updateOpening } from '../model/openings';
import { parsePlan, serializePlan } from '../model/serialize';
import type { Plan } from '../model/types';
import { near, planFromLoop, rect } from '../test/fixtures';
import { doorLeaf, hingeAtEndFor, hingeOnRight, leafDirection, swingSide } from './doorSwing';

/** 4 x 3 room with a 0.9 m door in the top wall (the wall running from (0,0) to (4,0)). */
function roomWithDoor(): { plan: Plan; id: string } {
  const plan = planFromLoop(rect(4, 3));
  const top = Object.values(plan.walls).find((w) => plan.nodes[w.a]!.y === 0 && plan.nodes[w.b]!.y === 0)!;
  return { plan: addOpening(plan, top.id, 'door', 2, 'd1'), id: 'd1' };
}

describe('door swing', () => {
  it('tells inside from outside and flips with the swing side', () => {
    const { plan, id } = roomWithDoor();
    const first = swingSide(plan, plan.openings[id]!);
    const flipped = updateOpening(plan, id, { flip: !plan.openings[id]!.flip });
    const second = swingSide(flipped, flipped.openings[id]!);
    expect(new Set([first, second])).toEqual(new Set(['inside', 'outside']));
  });

  it('has no inside or outside for a lone wall', () => {
    const plan = planFromLoop([{ x: 0, y: 0 }, { x: 4, y: 0 }, { x: 4, y: 0.01 }]);
    const wall = Object.values(plan.walls)[0]!;
    const withDoor = addOpening(plan, wall.id, 'door', 2, 'd');
    expect(swingSide(withDoor, withDoor.openings.d!)).toBeNull();
  });

  it('moves the hinge to the requested hand', () => {
    const { plan, id } = roomWithDoor();
    for (const right of [true, false]) {
      const o = plan.openings[id]!;
      const next = updateOpening(plan, id, { hingeAtEnd: hingeAtEndFor(plan, o, right) });
      expect(hingeOnRight(next, next.openings[id]!)).toBe(right);
    }
  });

  it('opens the leaf from along the wall to square across it', () => {
    const { plan, id } = roomWithDoor();
    const leaf = doorLeaf(plan, plan.openings[id]!);
    const shut = leafDirection(leaf, 0);
    const open = leafDirection(leaf, Math.PI / 2);
    expect(near(shut.x * leaf.closed.x + shut.y * leaf.closed.y, 1)).toBe(true);
    expect(near(open.x * leaf.towards.x + open.y * leaf.towards.y, 1)).toBe(true);
  });

  it('keeps the open angle in 0..180 and through a save', () => {
    const { plan, id } = roomWithDoor();
    const wide = updateOpening(plan, id, { openAngle: 400, hingeAtEnd: true });
    expect(wide.openings[id]!.openAngle).toBe(180);
    const loaded = parsePlan(serializePlan(updateOpening(wide, id, { openAngle: 35 })));
    expect(loaded.openings[id]).toMatchObject({ openAngle: 35, hingeAtEnd: true });
  });
});
