import { describe, expect, it } from 'vitest';
import { emptyPlan } from './defaults';
import { addOpeningWithWall, resizeStubDoor, stubLength, stubSizes } from './freeOpening';
import { addWall } from './walls';
import { deleteOpening } from './openings';
import { wallEnds } from './queries';
import { parsePlan, serializePlan } from './serialize';
import { resolveMove, walkObstacles } from '../geometry/walk';
import { updateOpening } from './openings';

describe('openings without a wall', () => {
  it('a low door in a hidden wall can be walked through, but not when the wall is shown', () => {
    const { plan, openingId, wallId } = addOpeningWithWall(emptyPlan(), 'door', { x: 4, y: 3 });
    const low = updateOpening(plan, openingId!, { height: 1 });
    const cross = (p: typeof low) => resolveMove(walkObstacles(p), { x: 4, y: 2 }, { x: 4, y: 4 });
    expect(cross(low).y).toBeCloseTo(4, 2);
    const shown = { ...low, walls: { ...low.walls, [wallId!]: { ...low.walls[wallId!]!, stubShown: true } } };
    expect(cross(shown).y).toBeLessThan(3);
  });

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

  it('resizes the wall on each side of the door and keeps the door where it is', () => {
    const { plan, openingId } = addOpeningWithWall(emptyPlan(), 'door', { x: 4, y: 3 });
    const wide = resizeStubDoor(plan, openingId!, { left: 1, right: 0.5 });
    const sizes = stubSizes(wide, openingId!)!;
    expect(sizes.left).toBeCloseTo(1, 6);
    expect(sizes.right).toBeCloseTo(0.5, 6);
    const o = wide.openings[openingId!]!;
    const wall = wide.walls[o.wallId]!;
    const { a } = wallEnds(wide, wall);
    expect(a.x + o.offset).toBeCloseTo(4, 6);
  });

  it('widens the door and its wall together, and leaves a hand-drawn wall alone', () => {
    const { plan, openingId } = addOpeningWithWall(emptyPlan(), 'door', { x: 4, y: 3 });
    const wider = resizeStubDoor(plan, openingId!, { width: 1.4 });
    expect(wider.openings[openingId!]!.width).toBe(1.4);
    expect(stubSizes(wider, openingId!)!.left).toBeCloseTo(stubSizes(plan, openingId!)!.left, 6);
    const drawn = { ...plan, walls: Object.fromEntries(Object.entries(plan.walls).map(([id, w]) => [id, { ...w, stub: undefined }])) } as typeof plan;
    expect(resizeStubDoor(drawn, openingId!, { left: 2 })).toBe(drawn);
  });

  it('fills a gap between two walls exactly and leaves those walls whole', () => {
    let plan = emptyPlan();
    plan = addWall(plan, { x: 0, y: 0 }, { x: 3, y: 0 }).plan;
    plan = addWall(plan, { x: 3.8, y: 0 }, { x: 7, y: 0 }).plan;
    const before = Object.values(plan.walls).map((w) => w.id).sort();
    const r = addOpeningWithWall(plan, 'door', { x: 3.4, y: 0 });
    const walls = Object.values(r.plan.walls);
    expect(walls).toHaveLength(3);
    expect(before.every((id) => r.plan.walls[id] && !r.plan.walls[id]!.stub)).toBe(true);
    const o = r.plan.openings[r.openingId!]!;
    expect(o.width).toBeCloseTo(0.8, 6);
    expect(stubSizes(r.plan, r.openingId!)).toMatchObject({ left: 0, right: 0 });
    expect(r.plan.walls[r.wallId!]!.stub).toBe(true);
  });

  it('moves the door wall ends when the sides are changed in a gap', () => {
    let plan = emptyPlan();
    plan = addWall(plan, { x: 0, y: 0 }, { x: 3, y: 0 }).plan;
    plan = addWall(plan, { x: 3.8, y: 0 }, { x: 7, y: 0 }).plan;
    const r = addOpeningWithWall(plan, 'door', { x: 3.4, y: 0 });
    const next = resizeStubDoor(r.plan, r.openingId!, { left: 1 });
    expect(stubSizes(next, r.openingId!)!.left).toBeCloseTo(1, 6);
  });
});
