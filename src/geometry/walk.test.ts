import { addItem, createItem } from '../model/items';
import { addOpening } from '../model/openings';
import { wallEnds } from '../model/queries';
import { planFromLoop, rect } from '../test/fixtures';
import type { Plan, Vec2 } from '../model/types';
import { isFree, resolveMove, walkObstacles, walkStart, WALK_RADIUS } from './walk';

const room = () => planFromLoop(rect(10, 8));
const wallAt = (plan: Plan, test: (a: Vec2, b: Vec2) => boolean) =>
  Object.values(plan.walls).find((w) => {
    const { a, b } = wallEnds(plan, w);
    return test(a, b);
  })!;
const north = (plan: Plan) => wallAt(plan, (a, b) => a.y === 0 && b.y === 0);

describe('walking', () => {
  it('stops at a wall and slides along it', () => {
    const obstacles = walkObstacles(room());
    const stopped = resolveMove(obstacles, { x: 5, y: 3 }, { x: 5, y: -4 });
    expect(stopped.y).toBeGreaterThan(0.1 + WALK_RADIUS - 1e-6);
    const slid = resolveMove(obstacles, { x: 5, y: 0.5 }, { x: 8, y: -2 });
    expect(slid.x).toBeGreaterThan(7);
    expect(slid.y).toBeGreaterThan(0.1 + WALK_RADIUS - 1e-6);
  });

  it('cannot cross a wall in one huge step', () => {
    const p = resolveMove(walkObstacles(room()), { x: 5, y: 3 }, { x: 5, y: -30 });
    expect(p.y).toBeGreaterThan(0);
  });

  it('walks through a door but not through a window', () => {
    let plan = room();
    const wall = north(plan);
    plan = addOpening(plan, wall.id, 'door', 2);
    plan = addOpening(plan, wall.id, 'window', 7);
    const obstacles = walkObstacles(plan);
    expect(resolveMove(obstacles, { x: 2, y: 2 }, { x: 2, y: -3 }).y).toBeLessThan(-2);
    expect(resolveMove(obstacles, { x: 7, y: 2 }, { x: 7, y: -3 }).y).toBeGreaterThan(0);
  });

  it('is stopped by furniture on the floor, not by rugs or wall TVs', () => {
    let plan = room();
    plan = addItem(plan, createItem('table-square', { x: 5, y: 3 }, 't'));
    plan = addItem(plan, createItem('rug', { x: 2, y: 3 }, 'r'));
    plan = addItem(plan, createItem('tv', { x: 8, y: 3 }, 'v'));
    const obstacles = walkObstacles(plan);
    expect(resolveMove(obstacles, { x: 5, y: 6 }, { x: 5, y: 0.8 }).y).toBeGreaterThan(3.3);
    expect(resolveMove(obstacles, { x: 2, y: 6 }, { x: 2, y: 3 }).y).toBeCloseTo(3);
    expect(resolveMove(obstacles, { x: 8, y: 6 }, { x: 8, y: 3 }).y).toBeCloseTo(3);
  });

  it('starts in the middle of the room, on a free spot', () => {
    const plan = addItem(room(), createItem('table-square', { x: 5, y: 4 }, 't'));
    const start = walkStart(plan);
    const clear = resolveMove(walkObstacles(plan), start, start);
    expect(clear.x).toBeCloseTo(start.x);
    expect(clear.y).toBeCloseTo(start.y);
    expect(Math.hypot(start.x - 5, start.y - 4)).toBeGreaterThan(0.3);
  });

  it('starts on the terrace outside the front garage door, facing the building', () => {
    // A 10 x 8 room whose south wall (y = 8) holds the garage door: the front.
    const plan = room();
    const south = wallAt(plan, (a, b) => a.y === 8 && b.y === 8);
    const withDoor = addOpening(plan, south.id, 'shutter', 5);
    const start = walkStart(withDoor);
    expect(start.y).toBeGreaterThan(8.5);
    expect(start.y).toBeLessThan(13.5);
    expect(Math.abs(start.x - 5)).toBeLessThan(1);
    // Facing north (yaw 0), up the plan and into the building.
    expect(Math.abs(Math.atan2(Math.sin(start.yaw), Math.cos(start.yaw)))).toBeLessThan(0.01);
  });

  it('keeps clear of the terrace tables instead of starting between them', () => {
    const base = room();
    const south = wallAt(base, (a, b) => a.y === 8 && b.y === 8);
    let plan = addOpening(base, south.id, 'shutter', 5);
    // A ring of tables right in front of the door.
    [[4, 9.4], [5, 9.4], [6, 9.4], [4.5, 10.6], [5.5, 10.6], [4, 11.8], [6, 11.8]].forEach(([x, y], i) => {
      plan = addItem(plan, createItem('table-square', { x: x!, y: y! }, `t${i}`));
    });
    const start = walkStart(plan);
    const obstacles = walkObstacles(plan);
    expect(start.y).toBeGreaterThan(8);
    expect(isFree(obstacles, start, 0.4)).toBe(true);
  });
});
