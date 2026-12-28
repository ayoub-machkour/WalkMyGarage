import { describe, expect, it } from 'vitest';
import { DEFAULT_WINDOWS } from '../model/upper';
import { buildFacade, sideZones, SIDE_INSET } from './facade';

const input = { width: 9, depth: 16, floors: 3, floorHeight: 3, overhang: 0.1, step: 0.15, topSpace: 1, windows: DEFAULT_WINDOWS };

describe('upper floors facade', () => {
  const facade = buildFacade(input);
  const front = facade.panels.filter((p) => p.rotY === 0);
  const left = facade.panels.filter((p) => p.rotY !== 0);

  it('puts one window per bay and floor on the front', () => {
    expect(front).toHaveLength(9);
    expect(front.filter((p) => p.kind === 'big')).toHaveLength(6);
    expect(front.filter((p) => p.kind === 'shutter')).toHaveLength(3);
  });

  it('gives the left side the 16 windows of the real building: 4 small per floor and 4 on the stairs', () => {
    expect(left).toHaveLength(16);
    expect(left.filter((p) => p.kind === 'side')).toHaveLength(12);
    expect(left.filter((p) => p.kind === 'stair')).toHaveLength(4);
    // The four stair windows are stacked in one column, strictly going down.
    const stairs = left.filter((p) => p.kind === 'stair').sort((a, b) => b.y - a.y);
    expect(new Set(stairs.map((p) => p.z)).size).toBe(1);
    expect(stairs[0]!.y).toBeGreaterThan(stairs[3]!.y);
  });

  it('steps the three front bays like stairs: left furthest, then the middle, the right closest to the garage', () => {
    const z = (kind: string, left: boolean) => front.filter((p) => p.kind === kind && (left ? p.x < 0 : p.x > 0))[0]!.z;
    const leftBay = z('big', true);
    const middle = front.find((p) => p.kind === 'shutter')!.z;
    const rightBay = z('big', false);
    expect(leftBay - middle).toBeCloseTo(0.15, 6);
    expect(middle - rightBay).toBeCloseTo(0.15, 6);
    for (const p of front) expect(Math.abs(p.x) + p.w / 2).toBeLessThanOrEqual(4.5);
  });

  it('keeps the right bay where it was when the step changes, and moves only the others', () => {
    const big = buildFacade({ ...input, step: 0.5 });
    const rightOf = (f: typeof facade) => f.panels.filter((p) => p.kind === 'big' && p.x > 0)[0]!.z;
    const leftOf = (f: typeof facade) => f.panels.filter((p) => p.kind === 'big' && p.x < 0 && p.rotY === 0)[0]!.z;
    expect(rightOf(big)).toBeCloseTo(rightOf(facade), 6);
    expect(leftOf(big) - leftOf(facade)).toBeCloseTo(0.7, 6);
  });

  it('closes the top with small walls across each step of the parapet', () => {
    // Along x at the boundaries between the bays, a stucco run reaches from one front to the other.
    for (const boundary of [-1.5, 1.5]) {
      const joins = facade.parts.filter((p) => p.kind === 'stucco' && Math.abs(p.x - boundary) < 1e-6 && p.y > 9.9 && p.d > 0.3);
      expect(joins.length).toBeGreaterThan(0);
    }
  });

  it('has no window on the right wall and stays within the footprint', () => {
    expect(facade.panels.every((p) => p.x <= 0 || p.rotY === 0)).toBe(true);
    for (const part of facade.parts.filter((q) => q.kind === 'stucco')) {
      expect(part.x - part.w / 2).toBeGreaterThanOrEqual(-4.5 - 1e-6);
      expect(part.x + part.w / 2).toBeLessThanOrEqual(4.5 + 1e-6);
      expect(part.z - part.d / 2).toBeGreaterThanOrEqual(-16 - 1e-6);
      expect(part.z + part.d / 2).toBeLessThanOrEqual(0.1 + 2 * 0.15 + 1e-6);
    }
  });

  it('leaves five ventilation slots in the parapet of each bay and steps the roofline', () => {
    // Between two slots there is solid parapet: five slots make six solid runs per bay.
    const runs = facade.parts.filter((p) => p.kind === 'stucco' && Math.abs(p.h - 0.24) < 1e-6);
    expect(runs).toHaveLength(18);
    const copings = facade.parts.filter((p) => p.kind === 'coping' && p.d < 0.4 && p.z > -0.3);
    expect(new Set(copings.map((c) => c.y)).size).toBe(3);
  });

  it('steps the left wall in towards the rear, around a set-back stairwell', () => {
    const zones = sideZones(16, 0);
    expect(zones.map((z) => z.inset)).toEqual([...SIDE_INSET]);
    expect(zones[0]!.z0).toBe(0);
    expect(zones[2]!.z1).toBe(-16);
    const small = left.filter((p) => p.kind === 'side');
    const xs = [...new Set(small.map((p) => p.x.toFixed(3)))].map(Number).sort((a, b) => a - b);
    expect(xs).toHaveLength(2);
    expect(xs[1]! - xs[0]!).toBeCloseTo(0.2, 6);
    const stairX = left.find((p) => p.kind === 'stair')!.x;
    expect(stairX - xs[0]!).toBeCloseTo(0.35, 6);
  });

  it('adds the space between the highest windows and the roof', () => {
    const tall = buildFacade({ ...input, topSpace: 2.5 });
    expect(tall.height - facade.height).toBeCloseTo(1.5, 6);
    // The windows themselves do not move.
    expect(tall.panels.filter((p) => p.rotY === 0).map((p) => p.y)).toEqual(front.map((p) => p.y));
  });

  it('uses the window sizes it is given', () => {
    const wide = buildFacade({ ...input, windows: { ...DEFAULT_WINDOWS, big: { width: 2.2, height: 1.2, sill: 0.8 } } });
    const big = wide.panels.find((p) => p.kind === 'big')!;
    expect([big.w, big.h]).toEqual([2.2, 1.2]);
  });

  it('scales with the number of floors', () => {
    expect(buildFacade({ ...input, floors: 1 }).panels.filter((p) => p.rotY === 0)).toHaveLength(3);
    expect(buildFacade({ ...input, floors: 1 }).panels.filter((p) => p.rotY !== 0)).toHaveLength(2 * 2 + 2);
    expect(facade.height).toBeCloseTo(10.72, 6);
  });
});
