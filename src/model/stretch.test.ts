import { emptyPlan } from './defaults';
import { addOpening, openingCenter } from './openings';
import { wallLength } from './queries';
import { setWallLength } from './stretch';
import { addWall } from './walls';
import { planFromLoop, rect } from '../test/fixtures';
import type { Plan } from './types';

const wallAt = (plan: Plan, x1: number, y1: number, x2: number, y2: number) =>
  Object.values(plan.walls).find((w) => {
    const a = plan.nodes[w.a]!;
    const b = plan.nodes[w.b]!;
    return a.x === x1 && a.y === y1 && b.x === x2 && b.y === y2;
  })!;

describe('setWallLength (stretch)', () => {
  it('keeps a rectangle rectangular', () => {
    const plan = planFromLoop(rect(4, 3));
    const top = wallAt(plan, 0, 0, 4, 0);
    const next = setWallLength(plan, top.id, 5.5);
    const xs = Object.values(next.nodes).map((n) => n.x).sort((p, q) => p - q);
    expect(xs).toEqual([0, 0, 5.5, 5.5]);
    expect(wallLength(next, next.walls[top.id]!)).toBeCloseTo(5.5);
  });

  it('can keep the end fixed instead of the start', () => {
    const plan = planFromLoop(rect(4, 3));
    const top = wallAt(plan, 0, 0, 4, 0);
    const next = setWallLength(plan, top.id, 3, 'b');
    const xs = Object.values(next.nodes).map((n) => n.x).sort((p, q) => p - q);
    expect(xs).toEqual([1, 1, 4, 4]);
  });

  it('moves interior partitions beyond the stretch plane and stretches crossing walls', () => {
    let plan = planFromLoop(rect(6, 4));
    plan = addWall(plan, { x: 4, y: 0 }, { x: 4, y: 4 }).plan; // partition at x=4
    const left = wallAt(plan, 0, 0, 4, 0);
    plan = setWallLength(plan, left.id, 3);
    const xs = [...new Set(Object.values(plan.nodes).map((n) => n.x))].sort((p, q) => p - q);
    expect(xs).toEqual([0, 3, 5]);
  });

  it('openings on the fixed side stay, openings beyond the plane travel', () => {
    // Short wall ends at x=4 (the stretch plane); a long wall crosses that plane.
    let plan = addWall(emptyPlan(), { x: 4, y: 0 }, { x: 0, y: 0 }).plan;
    plan = addWall(plan, { x: 0, y: 0 }, { x: 0, y: 2 }).plan;
    plan = addWall(plan, { x: 0, y: 2 }, { x: 8, y: 2 }).plan;
    const long = wallAt(plan, 0, 2, 8, 2);
    plan = addOpening(plan, long.id, 'window', 2, 'before');
    plan = addOpening(plan, long.id, 'door', 6, 'beyond');
    const short = wallAt(plan, 4, 0, 0, 0);
    plan = setWallLength(plan, short.id, 6, 'b');
    expect(openingCenter(plan, plan.openings.before!).x).toBeCloseTo(2);
    expect(openingCenter(plan, plan.openings.beyond!).x).toBeCloseTo(8);
    expect(wallLength(plan, plan.walls[long.id]!)).toBeCloseTo(10);
  });

  it('moves columns and furniture beyond the plane, leaves the rest', async () => {
    const { addItem, createItem } = await import('./items');
    let plan = planFromLoop(rect(4, 3));
    plan = addItem(plan, createItem('column', { x: 3.8, y: 1 }, 'far'));
    plan = addItem(plan, createItem('column', { x: 1, y: 1 }, 'near'));
    plan = setWallLength(plan, wallAt(plan, 0, 0, 4, 0).id, 4.5);
    expect(plan.items.far!.x).toBeCloseTo(3.8);
    expect(plan.items.near!.x).toBeCloseTo(1);
    // Items sit before the plane at x=4, so only nodes moved here; now one beyond it:
    plan = addItem(plan, createItem('chair', { x: 4.6, y: 1 }, 'outside'));
    plan = setWallLength(plan, wallAt(plan, 0, 0, 4.5, 0).id, 5);
    expect(plan.items.outside!.x).toBeCloseTo(5.1);
  });

  it('rejects non-positive lengths', () => {
    const plan = planFromLoop(rect(4, 3));
    const top = wallAt(plan, 0, 0, 4, 0);
    expect(setWallLength(plan, top.id, 0)).toBe(plan);
    expect(setWallLength(plan, top.id, Number.NaN)).toBe(plan);
  });
});
