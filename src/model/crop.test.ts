import { describe, expect, it } from 'vitest';
import { cropOf, croppedCorners, hasCrop, keptBox, resetCrop, setCrop } from './crop';
import { emptyPlan } from './defaults';
import { addItem, createItem } from './items';
import { parsePlan, serializePlan } from './serialize';

const base = { ...createItem('kitchen-sink-counter', { x: 5, y: 5 }, 'k'), width: 2, depth: 2 };
const plan = addItem(emptyPlan(), base);

describe('crop', () => {
  it('cuts metres off a side and leaves the rest in place', () => {
    const out = setCrop(plan, 'k', { left: 0.5, front: 1 }).items.k!;
    expect(hasCrop(out)).toBe(true);
    expect(keptBox(out)).toEqual({ x0: -0.5, x1: 1, z0: -1, z1: 0 });
    const xs = croppedCorners(out).map((c) => c.x);
    expect([Math.min(...xs), Math.max(...xs)]).toEqual([4.5, 6]);
  });

  it('follows the rotation of the object', () => {
    const turned = addItem(emptyPlan(), { ...base, rotation: Math.PI / 2 });
    const out = setCrop(turned, 'k', { right: 1 }).items.k!;
    // A quarter turn clockwise: the object's right side faces down the plan.
    const ys = croppedCorners(out).map((c) => c.y);
    expect([Math.min(...ys), Math.max(...ys)]).toEqual([4, 5]);
  });

  it('always keeps a sliver, and resets', () => {
    const out = setCrop(setCrop(plan, 'k', { left: 1.5 }), 'k', { right: 5 }).items.k!;
    expect(out.crop!.left + out.crop!.right).toBeLessThan(2);
    expect(keptBox(out).x1 - keptBox(out).x0).toBeGreaterThan(0.04);
    const back = resetCrop(plan.items.k ? setCrop(plan, 'k', { left: 1 }) : plan, 'k').items.k!;
    expect(back.crop).toBeUndefined();
    expect(cropOf(back)).toEqual({ left: 0, right: 0, back: 0, front: 0 });
  });

  it('survives the file format', () => {
    const out = setCrop(plan, 'k', { back: 0.7 });
    expect(parsePlan(serializePlan(out)).items.k!.crop).toEqual({ left: 0, right: 0, back: 0.7, front: 0 });
    expect(parsePlan(serializePlan(plan)).items.k!.crop).toBeUndefined();
  });
});
