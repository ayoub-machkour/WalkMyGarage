import { describe, expect, it } from 'vitest';
import { emptyPlan } from './defaults';
import { addOpening } from './openings';
import { parsePlan, serializePlan } from './serialize';
import { updateUpper } from './upper';
import { upperLayout } from './upperLayout';
import { addWall } from './walls';

function hall() {
  const first = addWall(emptyPlan(), { x: 0, y: 0 }, { x: 9, y: 0 });
  let plan = first.plan;
  for (const [a, b] of [[{ x: 9, y: 0 }, { x: 9, y: 16 }], [{ x: 9, y: 16 }, { x: 0, y: 16 }], [{ x: 0, y: 16 }, { x: 0, y: 0 }]] as const) plan = addWall(plan, a, b).plan;
  return plan;
}

describe('upper floors', () => {
  it('are off until asked, then come with the real building defaults', () => {
    expect(upperLayout(hall())).toBeNull();
    const plan = updateUpper(hall(), { on: true });
    expect(plan.settings.upper).toMatchObject({ on: true, floors: 3, floorHeight: 3, color: '#d16755', topSpace: 1, overhang: 0.1, foot: false });
  });

  it('clamp their numbers and survive a save and load', () => {
    const plan = updateUpper(hall(), { on: true, floors: 99, floorHeight: 0, color: 'nope' });
    expect(plan.settings.upper).toMatchObject({ floors: 8, floorHeight: 2.4, color: '#d16755' });
    expect(parsePlan(serializePlan(plan)).settings.upper).toEqual(plan.settings.upper);
  });

  it('stand on the street side, the wall with the garage doors, across its whole width', () => {
    let plan = hall();
    const south = Object.values(plan.walls).find((w) => plan.nodes[w.a]!.y === 16 && plan.nodes[w.b]!.y === 16)!;
    plan = updateUpper(addOpening(plan, south.id, 'shutter', 4.5), { on: true });
    const layout = upperLayout(plan)!;
    expect(layout.origin.y).toBeCloseTo(16.1, 6);
    expect(layout.width).toBeCloseTo(9.2, 6);
    expect(layout.depth).toBeCloseTo(16.2, 6);
    expect(layout.rotY).toBeCloseTo(0, 6);
    expect(layout.baseY).toBeCloseTo(3, 6);
  });

  it('turn with the street: a garage door in the north wall puts the front north', () => {
    let plan = hall();
    const north = Object.values(plan.walls).find((w) => plan.nodes[w.a]!.y === 0 && plan.nodes[w.b]!.y === 0)!;
    plan = updateUpper(addOpening(plan, north.id, 'shutter', 4.5), { on: true });
    const layout = upperLayout(plan)!;
    expect(layout.origin.y).toBeCloseTo(-0.1, 6);
    expect(Math.abs(layout.rotY)).toBeCloseTo(Math.PI, 6);
  });
});

describe('inside wall finish', () => {
  it('survives a save and load and can be cleared', async () => {
    const { setWallInner } = await import('./surfaces');
    let plan = hall();
    const id = Object.keys(plan.walls)[0]!;
    plan = setWallInner(plan, id, { material: 'oak', color: '#aa8855' });
    expect(parsePlan(serializePlan(plan)).walls[id]!.inner).toEqual({ material: 'oak', color: '#aa8855' });
    expect(setWallInner(plan, id, null).walls[id]!.inner).toBeUndefined();
  });
});
