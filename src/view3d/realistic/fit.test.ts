import { describe, expect, it } from 'vitest';
import { fitToBox } from './fit';

describe('fitToBox', () => {
  it('stretches a model into the object box, centred and standing on the floor', () => {
    const t = fitToBox({ min: [-1, 0.5, 2], max: [1, 2.5, 6] }, { width: 1, depth: 2, height: 0.5 });
    expect(t.scale).toEqual([0.5, 0.25, 0.5]);
    const apply = (p: [number, number, number]) => p.map((v, i) => v * t.scale[i]! + t.position[i]!);
    expect(apply([-1, 0.5, 2])).toEqual([-0.5, 0, -1]);
    expect(apply([1, 2.5, 6])).toEqual([0.5, 0.5, 1]);
  });

  it('survives flat models without dividing by zero', () => {
    const t = fitToBox({ min: [0, 0, 0], max: [1, 0, 1] }, { width: 1, depth: 1, height: 0.01 });
    expect(t.scale.every(Number.isFinite)).toBe(true);
  });
});
