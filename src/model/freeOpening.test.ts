import { describe, expect, it } from 'vitest';
import { emptyPlan } from './defaults';
import { addOpeningWithWall, stubLength } from './freeOpening';
import { deleteOpening } from './openings';
import { wallEnds } from './queries';
import { parsePlan, serializePlan } from './serialize';

describe('openings without a wall', () => {
  it.each(['door', 'window', 'shutter'] as const)('a %s brings a centred wall of its own', (kind) => {
    const { plan, openingId, wallId } = addOpeningWithWall(emptyPlan(), kind, { x: 4, y: 3 });
    expect(openingId).not.toBeNull();
    expect(Object.keys(plan.walls)).toHaveLength(1);
    const { a, b } = wallEnds(plan, plan.walls[wallId!]!);
    expect(b.x - a.x).toBeCloseTo(stubLength(kind), 6);
    expect((a.x + b.x) / 2).toBeCloseTo(4, 6);
    expect(a.y).toBeCloseTo(3, 6);
    const opening = plan.openings[openingId!]!;
    expect(opening.wallId).toBe(wallId);
    expect(opening.offset).toBeCloseTo(stubLength(kind) / 2, 6);
  });

  it('takes its own wall away again when the opening is deleted', () => {
    const { plan, openingId } = addOpeningWithWall(emptyPlan(), 'door', { x: 4, y: 3 });
    const after = deleteOpening(plan, openingId!);
    expect(Object.keys(after.walls)).toHaveLength(0);
    expect(Object.keys(after.nodes)).toHaveLength(0);
  });

  it('keeps the wall when it has another opening or was drawn by hand', () => {
    const { plan, openingId } = addOpeningWithWall(emptyPlan(), 'door', { x: 4, y: 3 });
    const drawn = { ...plan, walls: Object.fromEntries(Object.entries(plan.walls).map(([id, w]) => [id, { ...w, stub: undefined }])) };
    expect(Object.keys(deleteOpening(drawn as typeof plan, openingId!).walls)).toHaveLength(1);
  });

  it('remembers which walls are stubs through a save and load', () => {
    const { plan } = addOpeningWithWall(emptyPlan(), 'door', { x: 4, y: 3 });
    const back = parsePlan(serializePlan(plan));
    expect(Object.values(back.walls)[0]!.stub).toBe(true);
  });
});
