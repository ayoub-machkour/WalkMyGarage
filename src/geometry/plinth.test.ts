import { describe, expect, it } from 'vitest';
import { emptyPlan } from '../model/defaults';
import { addOpening } from '../model/openings';
import { addWall } from '../model/walls';
import { footStrips } from './plinth';

function hall() {
  let plan = emptyPlan();
  for (const [a, b] of [[{ x: 0, y: 0 }, { x: 9, y: 0 }], [{ x: 9, y: 0 }, { x: 9, y: 16 }], [{ x: 9, y: 16 }, { x: 0, y: 16 }], [{ x: 0, y: 16 }, { x: 0, y: 0 }]] as const) plan = addWall(plan, a, b).plan;
  return plan;
}

describe('foot of the left wall', () => {
  it('dresses only the west wall, facing outwards', () => {
    const strips = footStrips(hall());
    expect(strips).toHaveLength(1);
    expect(strips[0]!.out.x).toBeCloseTo(-1, 6);
    expect(strips[0]!.length).toBeCloseTo(16, 6);
    expect(strips[0]!.center.x).toBeCloseTo(0, 6);
  });

  it('leaves a gap for a door that reaches the floor but not for a window', () => {
    let plan = hall();
    const west = Object.values(plan.walls).find((w) => plan.nodes[w.a]!.x === 0 && plan.nodes[w.b]!.x === 0)!;
    plan = addOpening(plan, west.id, 'window', 4);
    expect(footStrips(plan)).toHaveLength(1);
    plan = addOpening(plan, west.id, 'door', 10);
    const strips = footStrips(plan);
    expect(strips).toHaveLength(2);
    expect(strips.reduce((s, x) => s + x.length, 0)).toBeLessThan(16 - 0.9);
  });
});
