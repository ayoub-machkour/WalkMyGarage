import { emptyPlan } from '../model/defaults';
import { addOpening } from '../model/openings';
import { addWall } from '../model/walls';
import { near, planFromLoop, rect } from '../test/fixtures';
import { corniceRuns, profilePoints } from './cornice';
import { footprintPolygon, junctionHubs, wallFootprint } from './footprint';
import { offsetLoop } from './offset';
import { exteriorFaces, findRooms } from './rooms';
import { snapPoint } from './snap';
import { signedArea } from './vec';
import { wallPieces } from './wallPieces';

describe('wall footprints', () => {
  it('mitres an L corner exactly', () => {
    let plan = addWall(emptyPlan(), { x: 0, y: 0 }, { x: 4, y: 0 }, { thickness: 0.2 }).plan;
    plan = addWall(plan, { x: 4, y: 0 }, { x: 4, y: 3 }, { thickness: 0.2 }).plan;
    const top = Object.values(plan.walls)[0]!;
    const pts = footprintPolygon(wallFootprint(plan, top));
    const xs = pts.map((p) => +p.x.toFixed(6)).sort((a, b) => a - b);
    expect(xs).toEqual([0, 0, 3.9, 4.1]);
  });

  it('keeps free ends square', () => {
    const plan = addWall(emptyPlan(), { x: 0, y: 0 }, { x: 2, y: 0 }, { thickness: 0.3 }).plan;
    const fp = wallFootprint(plan, Object.values(plan.walls)[0]!);
    expect(fp.aLeft).toEqual({ x: 0, y: 0.15 });
    expect(fp.bRight).toEqual({ x: 2, y: -0.15 });
  });

  it('fills T-junctions with a hub', () => {
    let plan = addWall(emptyPlan(), { x: 0, y: 0 }, { x: 4, y: 0 }).plan;
    plan = addWall(plan, { x: 2, y: 0 }, { x: 2, y: 3 }).plan;
    expect(junctionHubs(plan)).toHaveLength(1);
  });
});

describe('rooms', () => {
  it('finds one room with net area inside the walls', () => {
    const rooms = findRooms(planFromLoop(rect(4, 3)));
    expect(rooms).toHaveLength(1);
    expect(rooms[0]!.area).toBeCloseTo(3.8 * 2.8);
    expect(rooms[0]!.center.x).toBeCloseTo(2);
  });

  it('splits a room with a partition and keeps one exterior loop', () => {
    let plan = planFromLoop(rect(6, 4));
    plan = addWall(plan, { x: 2, y: 0 }, { x: 2, y: 4 }).plan;
    const areas = findRooms(plan).map((r) => r.area).sort((a, b) => a - b);
    expect(areas).toHaveLength(2);
    expect(areas[0]).toBeCloseTo(1.8 * 3.8);
    expect(exteriorFaces(plan)).toHaveLength(1);
  });

  it('has no rooms for open walls', () => {
    const plan = addWall(emptyPlan(), { x: 0, y: 0 }, { x: 3, y: 0 }).plan;
    expect(findRooms(plan)).toHaveLength(0);
  });

  it('room keys survive dimension edits', async () => {
    const { setWallLength } = await import('../model/stretch');
    const plan = planFromLoop(rect(4, 3));
    const before = findRooms(plan)[0]!.key;
    const wall = Object.values(plan.walls)[0]!;
    expect(findRooms(setWallLength(plan, wall.id, 7))[0]!.key).toBe(before);
  });
});

describe('offsetLoop', () => {
  it('grows a square uniformly', () => {
    const square = rect(2, 2);
    const grown = offsetLoop(square, [-1, -1, -1, -1]);
    expect(Math.abs(signedArea(grown))).toBeCloseTo(16);
  });
});

describe('wall pieces', () => {
  it('splits a wall around a window into four prisms', () => {
    let plan = addWall(emptyPlan(), { x: 0, y: 0 }, { x: 4, y: 0 }).plan;
    const id = Object.keys(plan.walls)[0]!;
    plan = addOpening(plan, id, 'window', 2);
    const pieces = wallPieces(plan, plan.walls[id]!);
    expect(pieces).toHaveLength(4);
    const below = pieces.find((p) => p.z0 === 0 && p.z1 === 0.9)!;
    expect(below).toBeDefined();
  });

  it('door leaves only a lintel above it', () => {
    let plan = addWall(emptyPlan(), { x: 0, y: 0 }, { x: 4, y: 0 }).plan;
    const id = Object.keys(plan.walls)[0]!;
    plan = addOpening(plan, id, 'door', 2);
    const pieces = wallPieces(plan, plan.walls[id]!);
    expect(pieces).toHaveLength(3);
    expect(pieces.some((p) => near(p.z0, 2.1))).toBe(true);
  });
});

describe('cornice', () => {
  it('profiles start and end on the wall face', () => {
    for (const kind of ['flat', 'step', 'cove', 'ogee'] as const) {
      const pts = profilePoints(kind, 0.3, 0.2);
      expect(pts[0]!.out).toBe(0);
      expect(pts[pts.length - 1]!.out).toBe(0);
      expect(Math.max(...pts.map((p) => p.out))).toBeCloseTo(0.2);
    }
  });

  it('exterior cornice wraps outside the walls, interior one inside', () => {
    const base = planFromLoop(rect(4, 3));
    const plan = { ...base, settings: { ...base.settings, cornice: { ...base.settings.cornice, interior: true } } };
    const runs = corniceRuns(plan);
    const ext = runs.find((r) => r.kind === 'exterior')!;
    const int = runs.find((r) => r.kind === 'interior')!;
    const outer = Math.abs(signedArea(ext.rings[0]!.loop));
    expect(outer).toBeCloseTo(4.2 * 3.2);
    const projected = Math.max(...ext.rings.map((r) => Math.abs(signedArea(r.loop))));
    expect(projected).toBeCloseTo(4.7 * 3.7);
    expect(Math.abs(signedArea(int.rings[0]!.loop))).toBeCloseTo(3.8 * 2.8);
    expect(ext.rings[ext.rings.length - 1]!.z).toBeCloseTo(3);
  });
});

describe('snapPoint', () => {
  const plan = planFromLoop(rect(4, 3));
  it('prefers existing corners', () => {
    expect(snapPoint(plan, { x: 4.05, y: 0.04 }, { grid: 0.1, radius: 0.2 }).kind).toBe('node');
  });
  it('snaps onto walls', () => {
    const r = snapPoint(plan, { x: 2.03, y: 0.05 }, { grid: 0.1, radius: 0.2 });
    expect(r.kind).toBe('wall');
    expect(r.point.y).toBeCloseTo(0);
  });
  it('locks angles while drawing', () => {
    const r = snapPoint(plan, { x: 7.02, y: 5.1 }, { grid: 0.1, radius: 0.2, from: { x: 7, y: 8 } });
    expect(r.kind).toBe('angle');
    expect(r.point.x).toBeCloseTo(7);
  });
  it('falls back to grid', () => {
    const r = snapPoint(plan, { x: 10.04, y: 10.06 }, { grid: 0.1, radius: 0.2 });
    expect(r.point.x).toBeCloseTo(10);
    expect(r.point.y).toBeCloseTo(10.1);
  });
});

describe('derivePlanGeometry', () => {
  it('points exterior normals away from the building', async () => {
    const { derivePlanGeometry } = await import('./derive');
    const plan = planFromLoop(rect(4, 3));
    const geo = derivePlanGeometry(plan);
    for (const w of geo.walls) {
      const wall = plan.walls[w.id]!;
      const a = plan.nodes[wall.a]!;
      const b = plan.nodes[wall.b]!;
      const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      const probe = { x: mid.x + w.outward.x, y: mid.y + w.outward.y };
      expect(probe.x < 0 || probe.x > 4 || probe.y < 0 || probe.y > 3).toBe(true);
      expect(w.exterior).toBe(true);
    }
  });
});

describe('exteriorSide', () => {
  it('tells which face of an exterior wall is outside', async () => {
    const { exteriorSide } = await import('./derive');
    let plan = planFromLoop(rect(4, 3));
    plan = addWall(plan, { x: 2, y: 0 }, { x: 2, y: 3 }).plan;
    const sides = Object.keys(plan.walls).map((id) => exteriorSide(plan, id));
    expect(sides.filter((s) => s === 0)).toHaveLength(1);
    // Top wall runs 0,0 -> 2,0 (left = +y = inside), so outside is its right side.
    const top = Object.values(plan.walls).find((w) => plan.nodes[w.a]!.y === 0 && plan.nodes[w.b]!.y === 0 && plan.nodes[w.a]!.x === 0)!;
    expect(exteriorSide(plan, top.id)).toBe(-1);
  });
});
