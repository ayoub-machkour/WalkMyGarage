import { describe, expect, it } from 'vitest';
import { emptyPlan } from './defaults';
import { addItem, createItem, itemCorners, resizeItem } from './items';

const box = { ...createItem('block', { x: 5, y: 5 }, 'b'), width: 2, depth: 1, height: 1, elevation: 0.5 };
const plan = addItem(emptyPlan(), box);
const edges = (p: typeof plan) => {
  const xs = itemCorners(p.items.b!).map((c) => c.x);
  const ys = itemCorners(p.items.b!).map((c) => c.y);
  return { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) };
};

describe('resizeItem', () => {
  it('grows around the centre by default', () => {
    const e = edges(resizeItem(plan, 'b', { width: 4 }));
    expect(e.left).toBeCloseTo(3);
    expect(e.right).toBeCloseTo(7);
  });

  it('grows only to the right or only to the left', () => {
    const right = edges(resizeItem(plan, 'b', { width: 4 }, { width: 'end', depth: 'both', height: 'end' }));
    expect([right.left, right.right]).toEqual([expect.closeTo(4), expect.closeTo(8)]);
    const left = edges(resizeItem(plan, 'b', { width: 4 }, { width: 'start', depth: 'both', height: 'end' }));
    expect([left.left, left.right]).toEqual([expect.closeTo(2), expect.closeTo(6)]);
  });

  it('follows the rotation of the object', () => {
    const turned = addItem(emptyPlan(), { ...box, rotation: Math.PI / 2 });
    const out = resizeItem(turned, 'b', { width: 4 }, { width: 'end', depth: 'both', height: 'end' });
    // Right side of a quarter-turned object points down the plan: its top edge stays, it grows downward.
    const ys = itemCorners(out.items.b!).map((c) => c.y);
    expect(Math.min(...ys)).toBeCloseTo(5 - 1);
    expect(Math.max(...ys)).toBeCloseTo(5 + 3);
  });

  it('keeps the base, the top or the middle of the height fixed', () => {
    const up = resizeItem(plan, 'b', { height: 2 }).items.b!;
    expect([up.elevation, up.elevation + up.height]).toEqual([0.5, 2.5]);
    const down = resizeItem(plan, 'b', { height: 0.5 }, { width: 'both', depth: 'both', height: 'start' }).items.b!;
    expect(down.elevation + down.height).toBeCloseTo(1.5);
    const mid = resizeItem(plan, 'b', { height: 0.5 }, { width: 'both', depth: 'both', height: 'both' }).items.b!;
    expect(mid.elevation + mid.height / 2).toBeCloseTo(1);
  });
});
