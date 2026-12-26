import { describe, expect, it } from 'vitest';
import { emptyPlan } from '../model/defaults';
import { addItem, createItem } from '../model/items';
import { addWall } from '../model/walls';
import { measure, shapeOf } from './measure';

const sized = (id: string, x: number, y: number, w: number, d: number) => ({ ...createItem('block', { x, y }, id), width: w, depth: d });

describe('measure', () => {
  const plan = addItem(addItem(emptyPlan(), sized('a', 0, 0, 2, 2)), sized('b', 6, 1, 2, 2));
  const a = shapeOf(plan, { kind: 'item', id: 'a' })!;
  const b = shapeOf(plan, { kind: 'item', id: 'b' })!;

  it('gives the edge gap, the centre distance and its parts', () => {
    const m = measure(a, b);
    expect(m.gap).toBeCloseTo(4);
    expect(m.centers).toBeCloseTo(Math.hypot(6, 1));
    expect([m.dx, m.dy]).toEqual([6, 1]);
    expect(m.from.x).toBeCloseTo(1);
    expect(m.to.x).toBeCloseTo(5);
  });

  it('is zero for objects that touch or overlap', () => {
    const near = shapeOf(addItem(plan, sized('c', 1.5, 0, 2, 2)), { kind: 'item', id: 'c' })!;
    expect(measure(a, near).gap).toBe(0);
    const inside = shapeOf(addItem(plan, sized('d', 0, 0, 0.5, 0.5)), { kind: 'item', id: 'd' })!;
    expect(measure(a, inside).gap).toBe(0);
  });

  it('measures to a wall face and to a corner point', () => {
    const { plan: withWall, wallIds } = addWall(plan, { x: 10, y: -3 }, { x: 10, y: 5 }, { thickness: 0.2 });
    const wall = shapeOf(withWall, { kind: 'wall', id: wallIds[0]! })!;
    expect(measure(b, wall).gap).toBeCloseTo(10 - 0.1 - 7);
    const corner = shapeOf(withWall, { kind: 'node', id: withWall.walls[wallIds[0]!]!.a })!;
    expect(corner.polygon).toHaveLength(1);
    expect(measure(corner, b).gap).toBeGreaterThan(0);
  });
});
