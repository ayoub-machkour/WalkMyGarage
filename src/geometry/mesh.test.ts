import { prismTriangles, sweepTriangles, triangleNormal } from './mesh';

const square = [
  { x: 0, y: 0 },
  { x: 1, y: 0 },
  { x: 1, y: 1 },
  { x: 0, y: 1 },
];

describe('prismTriangles', () => {
  it('emits 2 caps and 4 sides as 12 triangles', () => {
    const t = prismTriangles({ polygon: square, z0: 0, z1: 2 });
    expect(t.length).toBe(12 * 9);
  });

  it('top cap faces up and bottom cap faces down, for either winding', () => {
    for (const polygon of [square, [...square].reverse()]) {
      const t = prismTriangles({ polygon, z0: 0, z1: 2 });
      expect(triangleNormal(t, 0)[1]).toBeGreaterThan(0);
      expect(triangleNormal(t, 1)[1]).toBeLessThan(0);
    }
  });

  it('side faces point away from the centre', () => {
    const t = prismTriangles({ polygon: square, z0: 0, z1: 1 });
    // Triangles 0-3 are caps; sides follow.
    for (let i = 4; i < 12; i++) {
      const n = triangleNormal(t, i);
      const o = i * 9;
      const cx = (t[o]! + t[o + 3]! + t[o + 6]!) / 3 - 0.5;
      const cz = (t[o + 2]! + t[o + 5]! + t[o + 8]!) / 3 - 0.5;
      expect(n[0] * cx + n[2] * cz).toBeGreaterThan(0);
    }
  });
});

describe('sweepTriangles', () => {
  it('connects every ring segment with two triangles', () => {
    const rings = [
      { loop: square, z: 0 },
      { loop: square, z: 1 },
      { loop: square, z: 2 },
    ];
    expect(sweepTriangles(rings).length).toBe(2 * 4 * 2 * 9);
  });
});
