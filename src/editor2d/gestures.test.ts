import { pinch } from './gestures';
import { toPlan } from './viewport';

describe('pinch', () => {
  const v = { scale: 50, ox: 0, oy: 0 };

  it('pans when both fingers move together', () => {
    const next = pinch(v, [{ x: 0, y: 0 }, { x: 100, y: 0 }], [{ x: 30, y: 20 }, { x: 130, y: 20 }]);
    expect(next).toEqual({ scale: 50, ox: 30, oy: 20 });
  });

  it('zooms around the midpoint when fingers spread', () => {
    const before: [{ x: number; y: number }, { x: number; y: number }] = [{ x: 100, y: 100 }, { x: 200, y: 100 }];
    const next = pinch(v, before, [{ x: 50, y: 100 }, { x: 250, y: 100 }]);
    expect(next.scale).toBe(100);
    const p = toPlan(next, { x: 150, y: 100 });
    expect(p.x).toBeCloseTo(3);
    expect(p.y).toBeCloseTo(2);
  });
});
