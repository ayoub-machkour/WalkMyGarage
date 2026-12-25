import { describe, expect, it } from 'vitest';
import { emptyPlan } from '../model/defaults';
import { addItem, createItem } from '../model/items';
import { addRectangle } from '../model/shapes';
import type { Plan } from '../model/types';
import { itemClearances, setClearance } from './clearance';
import { alignItem } from './guides';

/** 9 × 16 m room with 0.20 m walls: inner faces at x 0.1 / 8.9 and y 0.1 / 15.9. */
function room(): Plan {
  return addRectangle(emptyPlan(), { x: 0, y: 0 }, { x: 9, y: 16 });
}

describe('itemClearances', () => {
  it('measures from each side of the object to the inner wall faces', () => {
    const plan = addItem(room(), { ...createItem('column', { x: 3, y: 5 }, 'c'), width: 0.25, depth: 0.25 });
    const by = Object.fromEntries(itemClearances(plan, plan.items.c!).map((c) => [c.side, c.distance]));
    expect(by.left).toBeCloseTo(3 - 0.125 - 0.1);
    expect(by.right).toBeCloseTo(8.9 - 3.125);
    expect(by.up).toBeCloseTo(5 - 0.125 - 0.1);
    expect(by.down).toBeCloseTo(15.9 - 5.125);
  });

  it('ignores the wall a column is built into', () => {
    const plan = addItem(room(), { ...createItem('column', { x: 0.05, y: 5 }, 'c'), width: 0.3, depth: 0.3 });
    const sides = itemClearances(plan, plan.items.c!).map((c) => c.side);
    expect(sides).not.toContain('left');
    expect(sides).toContain('right');
  });
});

describe('setClearance', () => {
  it('moves the object so the typed distance is exact', () => {
    let plan = addItem(room(), { ...createItem('column', { x: 3, y: 5 }, 'c'), width: 0.25, depth: 0.25 });
    plan = setClearance(plan, 'c', 'left', 1.5);
    const left = itemClearances(plan, plan.items.c!).find((c) => c.side === 'left')!;
    expect(left.distance).toBeCloseTo(1.5);
    expect(plan.items.c!.y).toBe(5);
    plan = setClearance(plan, 'c', 'down', 0.9);
    expect(plan.items.c!.y).toBeCloseTo(15.9 - 0.9 - 0.125);
  });

  it('ignores invalid values', () => {
    const plan = addItem(room(), createItem('column', { x: 3, y: 5 }, 'c'));
    expect(setClearance(plan, 'c', 'left', -1)).toBe(plan);
    expect(setClearance(plan, 'missing', 'left', 1)).toBe(plan);
  });
});

describe('alignItem', () => {
  it('snaps centres and edges to another object and reports guides', () => {
    let plan = addItem(room(), { ...createItem('column', { x: 3, y: 5 }, 'a'), width: 0.4, depth: 0.4 });
    plan = addItem(plan, { ...createItem('column', { x: 6, y: 9 }, 'b'), width: 0.4, depth: 0.4 });
    const result = alignItem(plan, plan.items.b!, { x: 3.04, y: 9 }, 0.1);
    expect(result.at.x).toBeCloseTo(3);
    expect(result.snappedX).toBe(true);
    const guide = result.guides.find((g) => g.axis === 'x')!;
    expect(guide.value).toBeCloseTo(3);
    expect(guide.from).toBeCloseTo(4.8);
    expect(guide.to).toBeCloseTo(9.2);
  });

  it('snaps to straight wall faces and leaves far positions alone', () => {
    const plan = addItem(room(), { ...createItem('column', { x: 4, y: 5 }, 'a'), width: 0.4, depth: 0.4 });
    const nearFace = alignItem(plan, plan.items.a!, { x: 0.33, y: 7.5 }, 0.05);
    expect(nearFace.at.x).toBeCloseTo(0.3); // left edge on the inner face at 0.1
    const free = alignItem(plan, plan.items.a!, { x: 4.5, y: 7.5 }, 0.05);
    expect(free.guides).toEqual([]);
    expect(free.at).toEqual({ x: 4.5, y: 7.5 });
  });
});
