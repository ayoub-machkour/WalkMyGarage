import { emptyPlan } from './defaults';
import { addOpening } from './openings';
import { wallLength, wallsAtNode } from './queries';
import { addWall, deleteWall, mergeIfOverlapping, moveNode, updateWall } from './walls';
import { planFromLoop, rect } from '../test/fixtures';

describe('addWall', () => {
  it('shares corners when a loop is closed', () => {
    const plan = planFromLoop(rect(4, 3));
    expect(Object.keys(plan.walls)).toHaveLength(4);
    expect(Object.keys(plan.nodes)).toHaveLength(4);
  });

  it('ignores zero-length and duplicate walls', () => {
    let plan = addWall(emptyPlan(), { x: 0, y: 0 }, { x: 0, y: 0 }).plan;
    expect(Object.keys(plan.walls)).toHaveLength(0);
    plan = addWall(plan, { x: 0, y: 0 }, { x: 2, y: 0 }).plan;
    plan = addWall(plan, { x: 2, y: 0 }, { x: 0, y: 0 }).plan;
    expect(Object.keys(plan.walls)).toHaveLength(1);
  });

  it('splits an existing wall at a T-junction and keeps openings in place', () => {
    let plan = addWall(emptyPlan(), { x: 0, y: 0 }, { x: 6, y: 0 }).plan;
    const wallId = Object.keys(plan.walls)[0]!;
    plan = addOpening(plan, wallId, 'door', 4.5, 'door1');
    plan = addWall(plan, { x: 3, y: 0 }, { x: 3, y: 4 }).plan;
    expect(Object.keys(plan.walls)).toHaveLength(3);
    const door = plan.openings.door1!;
    const host = plan.walls[door.wallId]!;
    expect(plan.nodes[host.a]!.x + door.offset).toBeCloseTo(4.5);
  });

  it('turns crossings into shared corners', () => {
    let plan = addWall(emptyPlan(), { x: 0, y: 2 }, { x: 4, y: 2 }).plan;
    plan = addWall(plan, { x: 2, y: 0 }, { x: 2, y: 4 }).plan;
    expect(Object.keys(plan.walls)).toHaveLength(4);
    const center = Object.values(plan.nodes).find((n) => n.x === 2 && n.y === 2)!;
    expect(wallsAtNode(plan, center.id)).toHaveLength(4);
  });
});

describe('editing walls', () => {
  it('moving a corner drags both attached walls', () => {
    const plan = planFromLoop(rect(4, 3));
    const corner = Object.values(plan.nodes).find((n) => n.x === 4 && n.y === 0)!;
    const moved = moveNode(plan, corner.id, { x: 5, y: 0 });
    const lengths = Object.values(moved.walls).map((w) => wallLength(moved, w)).sort();
    expect(lengths[3]).toBeCloseTo(5);
  });

  it('merges a dragged corner onto another one', () => {
    let plan = addWall(emptyPlan(), { x: 0, y: 0 }, { x: 2, y: 0 }).plan;
    plan = addWall(plan, { x: 3, y: 0 }, { x: 3, y: 2 }).plan;
    const loose = Object.values(plan.nodes).find((n) => n.x === 3 && n.y === 0)!;
    plan = moveNode(plan, loose.id, { x: 2.005, y: 0 });
    plan = mergeIfOverlapping(plan, loose.id);
    expect(Object.keys(plan.nodes)).toHaveLength(3);
  });

  it('deleting a wall removes its openings and orphan corners', () => {
    let plan = addWall(emptyPlan(), { x: 0, y: 0 }, { x: 3, y: 0 }).plan;
    const id = Object.keys(plan.walls)[0]!;
    plan = addOpening(plan, id, 'window', 1.5);
    plan = deleteWall(plan, id);
    expect(plan.walls).toEqual({});
    expect(plan.nodes).toEqual({});
    expect(plan.openings).toEqual({});
  });

  it('clamps thickness/height and shrinks openings that no longer fit', () => {
    let plan = addWall(emptyPlan(), { x: 0, y: 0 }, { x: 3, y: 0 }).plan;
    const id = Object.keys(plan.walls)[0]!;
    plan = addOpening(plan, id, 'door', 1.5, 'door1');
    plan = updateWall(plan, id, { height: 2, thickness: 0 });
    expect(plan.walls[id]!.thickness).toBe(0.05);
    expect(plan.openings.door1!.height).toBeLessThanOrEqual(1.95);
  });
});
