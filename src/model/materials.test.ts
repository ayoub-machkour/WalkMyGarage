import { describe, expect, it } from 'vitest';
import { planFromLoop, rect } from '../test/fixtures';
import { surfaceLook } from '../view3d/materials/surfaceLook';
import { emptyPlan } from './defaults';
import { addItem, createItem } from './items';
import { isGlass, MATERIALS, parseSurface } from './materials';
import { addOpening } from './openings';
import { addWall } from './walls';
import { parsePlan, serializePlan } from './serialize';
import { setAllWallsInner, setAllWallsSurface, setItemSurface, setOpeningSurface, setWallInner, setWallSurface, wallInner, wallSurface } from './surfaces';

const room = () => planFromLoop(rect(4, 3));
const firstWall = (plan: ReturnType<typeof room>) => Object.values(plan.walls)[0]!;

describe('surfaces', () => {
  it('accepts only known materials and plain hex colours', () => {
    expect(parseSurface({ material: 'glass', color: '#aabbcc' })).toEqual({ material: 'glass', color: '#aabbcc' });
    expect(parseSurface({ material: 'brick', color: 'url(x)' })).toEqual({ material: 'brick', color: null });
    expect(parseSurface({ material: 'lava' })).toBeUndefined();
    expect(parseSurface('glass')).toBeUndefined();
  });

  it('gives one wall its own finish, then back to the shared one', () => {
    const plan = room();
    const wall = firstWall(plan);
    const brick = setWallSurface(plan, wall.id, { material: 'brick', color: null });
    expect(wallSurface(brick, brick.walls[wall.id]!)).toEqual({ material: 'brick', color: null });
    const back = setWallSurface(brick, wall.id, null);
    expect('surface' in back.walls[wall.id]!).toBe(false);
    expect(wallSurface(back, back.walls[wall.id]!)).toEqual(plan.settings.wallSurface);
  });

  it('applies one finish to every wall and clears their own choices', () => {
    let plan = room();
    plan = setWallSurface(plan, firstWall(plan).id, { material: 'marble', color: null });
    const glass = { material: 'glass', color: null } as const;
    const next = setAllWallsSurface(plan, glass);
    expect(next.settings.wallSurface).toEqual(glass);
    expect(Object.values(next.walls).every((w) => wallSurface(next, w).material === 'glass')).toBe(true);
  });

  it('applies the outside finish to all walls without changing their inside', () => {
    const plan = room();
    const marble = { material: 'marble', color: null } as const;
    const glass = { material: 'glass', color: null } as const;
    const next = setAllWallsSurface(plan, glass);
    expect(Object.values(next.walls).every((w) => wallInner(next, w).material === plan.settings.wallSurface.material)).toBe(true);
    const inner = setAllWallsInner(next, marble);
    expect(Object.values(inner.walls).every((w) => wallInner(inner, w) === marble && wallSurface(inner, w).material === 'glass')).toBe(true);
  });

  it('paints both faces of a wall inside the building, and keeps them when the outside changes', () => {
    const plan0 = addWall(room(), { x: 2, y: 0 }, { x: 2, y: 3 }).plan;
    const partition = Object.values(plan0.walls).find((w) => plan0.nodes[w.a]!.x === 2 && plan0.nodes[w.b]!.x === 2)!;
    const sand = { material: 'plaster', color: '#e6d6bc' } as const;
    const glass = { material: 'glass', color: null } as const;
    const painted = setAllWallsInner(plan0, sand);
    expect(wallSurface(painted, painted.walls[partition.id]!)).toEqual(sand);
    expect(wallInner(painted, painted.walls[partition.id]!)).toEqual(sand);
    const outside = setAllWallsSurface(painted, glass);
    expect(wallSurface(outside, outside.walls[partition.id]!)).toEqual(sand);
    const others = Object.values(outside.walls).filter((w) => w.id !== partition.id);
    expect(others.every((w) => wallSurface(outside, w).material === 'glass' && wallInner(outside, w) === sand)).toBe(true);
  });

  it('leaves a glass partition glass when painting the inside', () => {
    const plan0 = addWall(room(), { x: 2, y: 0 }, { x: 2, y: 3 }).plan;
    const partition = Object.values(plan0.walls).find((w) => plan0.nodes[w.a]!.x === 2 && plan0.nodes[w.b]!.x === 2)!;
    const glass = { material: 'glass', color: null } as const;
    const withGlass = setWallSurface(setWallInner(plan0, partition.id, glass), partition.id, glass);
    const painted = setAllWallsInner(withGlass, { material: 'plaster', color: null });
    expect(wallSurface(painted, painted.walls[partition.id]!).material).toBe('glass');
    expect(wallInner(painted, painted.walls[partition.id]!).material).toBe('glass');
  });

  it('keeps opening and object finishes through a save and load', () => {
    let plan = room();
    plan = addOpening(plan, firstWall(plan).id, 'door', 2, 'd1');
    plan = setOpeningSurface(plan, 'd1', { material: 'frosted-glass', color: null });
    plan = addItem(plan, createItem('column', { x: 1, y: 1 }, 'c1'));
    plan = setItemSurface(plan, 'c1', { material: 'marble', color: '#ffeedd' });
    plan = setWallSurface(plan, firstWall(plan).id, { material: 'oak', color: null });
    const loaded = parsePlan(serializePlan(plan));
    expect(loaded.openings.d1!.surface).toEqual({ material: 'frosted-glass', color: null });
    expect(loaded.items.c1!.surface).toEqual({ material: 'marble', color: '#ffeedd' });
    expect(loaded.walls[firstWall(plan).id]!.surface).toEqual({ material: 'oak', color: null });
  });

  it('reads the paint colour of older plan files', () => {
    const raw = JSON.parse(serializePlan(emptyPlan()));
    delete raw.plan.settings.wallSurface;
    raw.plan.settings.wallColor = '#123456';
    expect(parsePlan(JSON.stringify(raw)).settings.wallSurface).toEqual({ material: 'paint', color: '#123456' });
  });
});

describe('surface looks', () => {
  it('draws glass see-through and everything else opaque', () => {
    for (const m of MATERIALS) {
      const look = surfaceLook({ material: m.id, color: null });
      expect(look.opacity < 1).toBe(isGlass(m.id));
    }
  });

  it('shows a tint when set, else the natural colour of a plain material', () => {
    expect(surfaceLook({ material: 'steel', color: null }).color).toBe('#c9cdd0');
    expect(surfaceLook({ material: 'steel', color: '#ff0000' }).color).toBe('#ff0000');
    expect(surfaceLook({ material: 'brass', color: null }).metalness).toBeGreaterThan(0.5);
  });
});
