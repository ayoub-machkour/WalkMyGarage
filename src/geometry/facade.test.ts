import { describe, expect, it } from 'vitest';
import { buildFacade } from './facade';

const input = { width: 9, depth: 16, floors: 3, floorHeight: 3, protrusion: 0.15 };

describe('upper floors facade', () => {
  const facade = buildFacade(input);

  it('puts one window per bay and floor on the front, and three small ones per floor on the left', () => {
    const front = facade.panels.filter((p) => p.rotY === 0);
    const left = facade.panels.filter((p) => p.rotY !== 0);
    expect(front).toHaveLength(9);
    expect(left).toHaveLength(9);
    expect(front.filter((p) => p.kind === 'big')).toHaveLength(6);
    expect(front.filter((p) => p.kind === 'shutter')).toHaveLength(3);
  });

  it('keeps the middle bay forward and every window inside its bay', () => {
    const middle = facade.panels.filter((p) => p.rotY === 0 && p.kind === 'shutter');
    const sides = facade.panels.filter((p) => p.rotY === 0 && p.kind === 'big');
    for (const m of middle) expect(m.z).toBeGreaterThan(Math.max(...sides.map((s) => s.z)));
    for (const p of [...middle, ...sides]) {
      expect(Math.abs(p.x) + p.w / 2).toBeLessThanOrEqual(4.5);
    }
  });

  it('has no window on the right wall and stays within the footprint', () => {
    expect(facade.panels.every((p) => p.x <= 0 || p.rotY === 0)).toBe(true);
    for (const part of facade.parts.filter((q) => q.kind === 'stucco')) {
      expect(part.x - part.w / 2).toBeGreaterThanOrEqual(-4.5 - 1e-6);
      expect(part.x + part.w / 2).toBeLessThanOrEqual(4.5 + 1e-6);
      expect(part.z - part.d / 2).toBeGreaterThanOrEqual(-16 - 1e-6);
      expect(part.z + part.d / 2).toBeLessThanOrEqual(0.15 + 1e-6);
    }
  });

  it('leaves five ventilation slots in the parapet of each bay and steps the roofline', () => {
    // Between two slots there is solid parapet: five slots make six solid runs per bay.
    const runs = facade.parts.filter((p) => p.kind === 'stucco' && Math.abs(p.h - 0.24) < 1e-6);
    expect(runs).toHaveLength(18);
    const copings = facade.parts.filter((p) => p.kind === 'coping' && p.d < 0.4 && p.z > -0.3);
    expect(new Set(copings.map((c) => c.y)).size).toBe(3);
  });

  it('steps the left wall in towards the rear, and its windows with it', () => {
    const left = facade.panels.filter((p) => p.rotY !== 0);
    const xs = [...new Set(left.map((p) => p.x.toFixed(3)))].map(Number).sort((a, b) => a - b);
    expect(xs).toHaveLength(3);
    expect(xs[1]! - xs[0]!).toBeCloseTo(0.2, 6);
    expect(xs[2]! - xs[1]!).toBeCloseTo(0.2, 6);
    // The window of the first third is the furthest out, the one at the rear the furthest in.
    const front = left.find((p) => p.z > -16 / 3)!;
    const rear = left.find((p) => p.z < (-16 * 2) / 3)!;
    expect(rear.x - front.x).toBeCloseTo(0.4, 6);
    // The right wall stays flush.
    const rightEdge = Math.max(...facade.parts.filter((p) => p.kind === 'stucco').map((p) => p.x + p.w / 2));
    expect(rightEdge).toBeCloseTo(4.5, 6);
  });

  it('scales with the number of floors', () => {
    expect(buildFacade({ ...input, floors: 1 }).panels.filter((p) => p.rotY === 0)).toHaveLength(3);
    expect(buildFacade({ ...input, floors: 3 }).height).toBeCloseTo(9.72, 6);
  });
});
