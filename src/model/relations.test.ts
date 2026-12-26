import { describe, expect, it } from 'vitest';
import { distance } from '../geometry/vec';
import { emptyPlan } from './defaults';
import { setWallsLocked } from './locks';
import { angleBetween, applyRelation } from './relations';
import { wallDirection, wallLength } from './queries';
import { deleteWall, moveNode, addWall } from './walls';
import { parsePlan, serializePlan } from './serialize';

/** Two separate walls: A horizontal, B tilted about 20 degrees. */
function twoWalls() {
  const first = addWall(emptyPlan(), { x: 0, y: 0 }, { x: 4, y: 0 });
  const second = addWall(first.plan, { x: 1, y: 3 }, { x: 4, y: 4.09 });
  return { plan: second.plan, a: first.wallIds[0]!, b: second.wallIds[0]! };
}

describe('relations', () => {
  it('makes the second wall parallel and keeps its length and midpoint', () => {
    const { plan, a, b } = twoWalls();
    const before = wallLength(plan, plan.walls[b]!);
    const out = applyRelation(plan, 'parallel', a, b);
    expect(out.changed).toBe(b);
    expect(angleBetween(out.plan, a, b)).toBeCloseTo(0, 5);
    expect(wallLength(out.plan, out.plan.walls[b]!)).toBeCloseTo(before, 6);
  });

  it('makes it perpendicular', () => {
    const { plan, a, b } = twoWalls();
    const out = applyRelation(plan, 'perpendicular', a, b);
    expect(angleBetween(out.plan, a, b)).toBeCloseTo(90, 5);
  });

  it('gives equal length and puts a wall on the other one line', () => {
    const { plan, a, b } = twoWalls();
    expect(wallLength(applyRelation(plan, 'equal', a, b).plan, applyRelation(plan, 'equal', a, b).plan.walls[b]!)).toBeCloseTo(4, 6);
    const line = applyRelation(plan, 'collinear', a, b).plan;
    for (const id of [line.walls[b]!.a, line.walls[b]!.b]) expect(line.nodes[id]!.y).toBeCloseTo(0, 6);
  });

  it('changes the other wall when the second one is fixed, and nothing when both are', () => {
    const { plan, a, b } = twoWalls();
    const fixedB = setWallsLocked(plan, [b], true);
    const out = applyRelation(fixedB, 'parallel', a, b);
    expect(out.changed).toBe(a);
    expect(angleBetween(out.plan, a, b)).toBeCloseTo(0, 5);
    const both = setWallsLocked(plan, [a, b], true);
    const none = applyRelation(both, 'parallel', a, b);
    expect(none.changed).toBeNull();
    expect(none.plan).toBe(both);
  });
});

describe('relations between walls that meet', () => {
  /** A square room: walls 0 and 1 share a corner. */
  const room = () => {
    let plan = emptyPlan();
    const ids: string[] = [];
    for (const [p, q] of [
      [{ x: 0, y: 0 }, { x: 4, y: 0 }],
      [{ x: 4, y: 0 }, { x: 4, y: 3 }],
    ] as const) {
      const out = addWall(plan, p, q);
      plan = out.plan;
      ids.push(out.wallIds[0]!);
    }
    return { plan, a: ids[0]!, b: ids[1]! };
  };

  it('never moves the reference wall: the shared corner stays and the other end turns', () => {
    const { plan, a, b } = room();
    const out = applyRelation(plan, 'parallel', a, b).plan;
    expect(angleBetween(out, a, b)).toBeCloseTo(0, 5);
    for (const id of [plan.walls[a]!.a, plan.walls[a]!.b]) expect(out.nodes[id]).toEqual(plan.nodes[id]);
    expect(wallLength(out, out.walls[b]!)).toBeCloseTo(3, 6);
  });

  it('gives equal length without touching the reference', () => {
    const { plan, a, b } = room();
    const out = applyRelation(plan, 'equal', a, b).plan;
    expect(wallLength(out, out.walls[b]!)).toBeCloseTo(4, 6);
    expect(wallLength(out, out.walls[a]!)).toBeCloseTo(4, 6);
  });
});

describe('fixed walls', () => {
  it('cannot be moved, resized or deleted, but survive the file format', () => {
    const { plan, a } = twoWalls();
    const fixed = setWallsLocked(plan, [a], true);
    const node = fixed.walls[a]!.b;
    expect(moveNode(fixed, node, { x: 9, y: 9 })).toBe(fixed);
    expect(deleteWall(fixed, a)).toBe(fixed);
    expect(distance(fixed.nodes[node]!, { x: 4, y: 0 })).toBe(0);
    expect(parsePlan(serializePlan(fixed)).walls[a]!.locked).toBe(true);
    expect(wallDirection(fixed, fixed.walls[a]!)).toEqual({ x: 1, y: 0 });
    const free = setWallsLocked(fixed, [a], false);
    expect(free.walls[a]!.locked).toBeUndefined();
    expect(moveNode(free, node, { x: 9, y: 9 })).not.toBe(free);
  });
});

describe('raised walls', () => {
  it('lifts the whole wall and keeps its height, and survives the file format', async () => {
    const { updateWall } = await import('./walls');
    const { wallPieces } = await import('../geometry/wallPieces');
    const { plan, a } = twoWalls();
    const raised = updateWall(updateWall(plan, a, { height: 2 }), a, { elevation: 1.5 });
    expect(raised.walls[a]!.height).toBe(2);
    expect(raised.walls[a]!.elevation).toBe(1.5);
    for (const piece of wallPieces(raised, raised.walls[a]!)) {
      expect(piece.z0).toBeCloseTo(1.5);
      expect(piece.z1).toBeCloseTo(3.5);
    }
    // Lifting further moves the top with it; changing the height never moves the bottom.
    const higher = updateWall(raised, a, { elevation: 4 }).walls[a]!;
    expect([higher.height, higher.elevation]).toEqual([2, 4]);
    const taller = updateWall(raised, a, { height: 3 }).walls[a]!;
    expect([taller.height, taller.elevation]).toEqual([3, 1.5]);
    expect(parsePlan(serializePlan(raised)).walls[a]!.elevation).toBe(1.5);
    expect(updateWall(raised, a, { elevation: 0 }).walls[a]!.elevation).toBeUndefined();
  });
});

describe('garage door roller box', () => {
  it('is on by default and can be switched off and on again', async () => {
    const { addOpening, updateOpening } = await import('./openings');
    const { plan, a } = twoWalls();
    const withDoor = addOpening(plan, a, 'shutter', 2);
    const id = Object.keys(withDoor.openings)[0]!;
    expect(withDoor.openings[id]!.rollerBox).toBeUndefined();
    const off = updateOpening(withDoor, id, { rollerBox: false });
    expect(off.openings[id]!.rollerBox).toBe(false);
    expect(parsePlan(serializePlan(off)).openings[id]!.rollerBox).toBe(false);
    expect(updateOpening(off, id, { rollerBox: true }).openings[id]!.rollerBox).toBeUndefined();
  });
});

describe('opening height', () => {
  it('can exceed the wall height, which then grows to fit', async () => {
    const { addOpening, updateOpening } = await import('./openings');
    const { plan, a } = twoWalls();
    const withDoor = addOpening(plan, a, 'shutter', 2);
    const id = Object.keys(withDoor.openings)[0]!;
    const wallHeight = withDoor.walls[a]!.height;
    const taller = updateOpening(withDoor, id, { height: wallHeight + 1.5 });
    expect(taller.openings[id]!.height).toBeCloseTo(wallHeight + 1.5);
    expect(taller.walls[a]!.height).toBeCloseTo(wallHeight + 1.5);
    // Making it shorter leaves the wall alone.
    expect(updateOpening(taller, id, { height: 2 }).walls[a]!.height).toBeCloseTo(wallHeight + 1.5);
  });
});
