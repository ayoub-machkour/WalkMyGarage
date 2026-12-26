import { addItem, createItem } from '../model/items';
import { addOpening } from '../model/openings';
import { wallEnds } from '../model/queries';
import type { Plan, Vec2 } from '../model/types';
import { planFromLoop, rect } from '../test/fixtures';
import { findRooms } from './rooms';
import { buildTour } from './tour';
import { isFree, walkObstacles } from './walk';

/** Two rooms side by side (6 x 5 and 5 x 5) sharing a wall at x = 6, with an outside door. */
function twoRooms(withDoor: boolean): Plan {
  let plan = planFromLoop(rect(6, 5));
  plan = planFromLoop(rect(5, 5, 6, 0), plan);
  const wall = (test: (a: Vec2, b: Vec2) => boolean) =>
    Object.values(plan.walls).find((w) => {
      const { a, b } = wallEnds(plan, w);
      return test(a, b);
    })!;
  plan = addOpening(plan, wall((a, b) => a.y === 5 && b.y === 5 && a.x < 6 && b.x < 6 || (a.y === 5 && b.y === 5 && a.x === 6 && b.x === 0)).id, 'door', 3);
  if (withDoor) {
    const shared = wall((a, b) => a.x === 6 && b.x === 6);
    plan = addOpening(plan, shared.id, 'door', 2.5);
  }
  return plan;
}

const sample = (tour: NonNullable<ReturnType<typeof buildTour>>, step = 0.25) =>
  Array.from({ length: Math.floor(tour.duration / step) + 1 }, (_, i) => tour.poseAt(i * step));

describe('automatic tour', () => {
  it('has nothing to show without a room', () => {
    expect(buildTour(planFromLoop([]))).toBeNull();
  });

  it('visits every room through the door and never touches anything', () => {
    let plan = twoRooms(true);
    plan = addItem(plan, createItem('table-square', { x: 3, y: 2.5 }, 't'));
    const tour = buildTour(plan)!;
    expect(tour.rooms).toHaveLength(2);
    const rooms = findRooms(plan);
    const obstacles = walkObstacles(plan);
    const poses = sample(tour);
    const blocked = poses.filter((p) => !isFree(obstacles, p, 0.2));
    expect(blocked.slice(0, 3)).toEqual([]);
    for (const room of rooms) expect(tour.rooms).toContain(room.key);
    const seen = new Set(poses.map((p) => tour.roomAt(tour.duration * 0 + poses.indexOf(p) * 0.25)).filter(Boolean));
    expect(seen.size).toBe(2);
  });

  it('only shows the rooms it can get into', () => {
    const tour = buildTour(twoRooms(false))!;
    expect(tour.rooms).toHaveLength(1);
  });

  it('moves smoothly and turns all the way round in each room', () => {
    const tour = buildTour(twoRooms(true))!;
    const poses = sample(tour, 0.1);
    for (let i = 1; i < poses.length; i++) {
      const jump = Math.hypot(poses[i]!.x - poses[i - 1]!.x, poses[i]!.y - poses[i - 1]!.y);
      expect(jump).toBeLessThan(0.2); // under 2 m/s
    }
    const yaws = poses.map((p) => p.yaw);
    expect(Math.max(...yaws) - Math.min(...yaws)).toBeGreaterThan(2 * Math.PI);
    expect(tour.poseAt(0)).toEqual(tour.poseAt(-5));
    expect(tour.poseAt(tour.duration + 5)).toEqual(tour.poseAt(tour.duration));
  });

  it('starts just inside the outside door, facing into the room', () => {
    const tour = buildTour(twoRooms(true))!;
    const start = tour.poseAt(0);
    expect(start.y).toBeLessThan(5);
    expect(start.y).toBeGreaterThan(3.5);
    // Door in the south wall: looking north (yaw 0).
    expect(Math.cos(start.yaw)).toBeGreaterThan(0.9);
  });
});

describe('long rooms', () => {
  it('stops several times along a long hall, not only in the middle', () => {
    const hall = buildTour(planFromLoop(rect(9, 25)))!;
    const square = buildTour(planFromLoop(rect(6, 6)))!;
    expect(hall.duration).toBeGreaterThan(square.duration + 20);
    const stops = sample(hall, 0.5).filter((p, i, all) => i > 0 && Math.hypot(p.x - all[i - 1]!.x, p.y - all[i - 1]!.y) < 1e-9);
    const ys = new Set(stops.map((p) => Math.round(p.y)));
    expect(ys.size).toBeGreaterThanOrEqual(3);
  });

  it('moves and turns slowly enough to feel like a film, never in a rush', () => {
    const tour = buildTour(twoRooms(true))!;
    const poses = sample(tour, 0.1);
    let fastestMove = 0;
    let fastestTurn = 0;
    for (let i = 1; i < poses.length; i++) {
      const a = poses[i - 1]!;
      const b = poses[i]!;
      fastestMove = Math.max(fastestMove, Math.hypot(b.x - a.x, b.y - a.y) / 0.1);
      const turn = Math.abs(((b.yaw - a.yaw + 3 * Math.PI) % (2 * Math.PI)) - Math.PI);
      fastestTurn = Math.max(fastestTurn, (turn * 180) / Math.PI / 0.1);
    }
    expect(fastestMove).toBeLessThan(1.0); // metres per second
    expect(fastestTurn).toBeLessThan(30); // degrees per second
  });
});
