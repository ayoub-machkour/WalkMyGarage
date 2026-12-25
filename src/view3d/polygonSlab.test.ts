import { triangleNormal } from '../geometry/mesh';
import { slabTriangles } from './polygonSlab';

describe('slabTriangles', () => {
  const lShape = [
    { x: 0, y: 0 },
    { x: 4, y: 0 },
    { x: 4, y: 2 },
    { x: 2, y: 2 },
    { x: 2, y: 4 },
    { x: 0, y: 4 },
  ];

  it('triangulates concave outlines with an upward top face', () => {
    for (const poly of [lShape, [...lShape].reverse()]) {
      const t = slabTriangles(poly, 0, 0.2);
      expect(triangleNormal(t, 0)[1]).toBeGreaterThan(0);
      expect(triangleNormal(t, 1)[1]).toBeLessThan(0);
    }
  });

  it('covers the outline area exactly once on top', () => {
    const t = slabTriangles(lShape, 0, 1);
    let area = 0;
    for (let i = 0; i < t.length; i += 18) {
      const n = triangleNormal(t, i / 9);
      area += Math.abs(n[1]) / 2;
    }
    expect(area).toBeCloseTo(12);
  });
});
