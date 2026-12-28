import { triangleNormal } from '../geometry/mesh';
import { emptyPlan } from '../model/defaults';
import { addOpening } from '../model/openings';
import { addWall } from '../model/walls';
import { wallTriangles } from './wallMesh';

/** Sum of triangle areas whose normal points along +z (the wall's left face for a wall along +x). */
function areaFacing(t: number[], axis: 0 | 1 | 2, sign: 1 | -1) {
  let area = 0;
  for (let i = 0; i < t.length / 9; i++) {
    const n = triangleNormal(t, i);
    const len = Math.hypot(...n);
    if (len > 0 && (n[axis] * sign) / len > 0.99) area += len / 2;
  }
  return area;
}

describe('wallTriangles', () => {
  const base = addWall(emptyPlan(), { x: 0, y: 0 }, { x: 4, y: 0 }, { thickness: 0.2, height: 3 }).plan;
  const id = Object.keys(base.walls)[0]!;

  it('builds a closed box for a plain free-standing wall', () => {
    const t = wallTriangles(base, base.walls[id]!);
    expect(areaFacing(t, 2, 1)).toBeCloseTo(12); // left face (+perp = +y plan = +z world)
    expect(areaFacing(t, 2, -1)).toBeCloseTo(12);
    expect(areaFacing(t, 1, 1)).toBeCloseTo(0.8); // top
    expect(areaFacing(t, 0, -1)).toBeCloseTo(0.6); // start cap
  });

  it('cuts window holes and door notches out of both faces', () => {
    let plan = addOpening(base, id, 'window', 1); // 1.2 × 1.3
    plan = addOpening(plan, id, 'door', 3); // 0.9 × 2.1
    const t = wallTriangles(plan, plan.walls[id]!);
    const expected = 12 - 1.2 * 1.3 - 0.9 * 2.1;
    expect(areaFacing(t, 2, 1)).toBeCloseTo(expected);
    expect(areaFacing(t, 2, -1)).toBeCloseTo(expected);
    // Window sill reveal faces up alongside the wall top.
    expect(areaFacing(t, 1, 1)).toBeCloseTo(0.8 + 1.2 * 0.2);
  });
});

describe('lifted walls in 3D', () => {
  it('rise with Above floor and keep their height', async () => {
    const { emptyPlan } = await import('../model/defaults');
    const { addWall, updateWall } = await import('../model/walls');
    const made = addWall(emptyPlan(), { x: 0, y: 0 }, { x: 4, y: 0 });
    const id = made.wallIds[0]!;
    const lifted = updateWall(updateWall(made.plan, id, { height: 2 }), id, { elevation: 5 });
    const tris = wallTriangles(lifted, lifted.walls[id]!);
    const ys = tris.filter((_, i) => i % 3 === 1);
    expect(Math.min(...ys)).toBeCloseTo(5);
    expect(Math.max(...ys)).toBeCloseTo(7);
  });
});

describe('wall faces by side', () => {
  it('sends the chosen long face to its own mesh and keeps every triangle', () => {
    const { plan, wallIds } = addWall(emptyPlan(), { x: 0, y: 0 }, { x: 4, y: 0 });
    const wall = plan.walls[wallIds[0]!]!;
    const all = wallTriangles(plan, wall);
    const outside: number[] = [];
    const inside: number[] = [];
    wallTriangles(plan, wall, outside, { sign: -1, out: inside });
    expect(inside.length).toBeGreaterThan(0);
    expect(outside.length + inside.length).toBe(all.length);
    // The wall runs along +x: its right face (sign -1) looks towards -z.
    expect(areaFacing(inside, 2, -1)).toBeGreaterThan(0);
    expect(areaFacing(inside, 2, 1)).toBe(0);
  });
});
