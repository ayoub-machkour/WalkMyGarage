import { findRooms } from '../../geometry/rooms';
import { boundsOf } from '../../editor2d/viewport';
import { garagePlan } from './garage';

describe('garage preset', () => {
  const plan = garagePlan();

  it('matches the printed outer dimensions', () => {
    const b = boundsOf(Object.values(plan.nodes))!;
    // Node positions are wall centrelines: add half a wall on each side.
    expect(b.maxX - b.minX + 0.2).toBeCloseTo(9.02);
    expect(b.maxY - b.minY + 0.2).toBeCloseTo(25.55);
  });

  it('has 21 movable columns and a two-flight staircase', () => {
    const items = Object.values(plan.items);
    const columns = items.filter((i) => i.type === 'column');
    expect(columns).toHaveLength(21);
    expect(columns.every((c) => !c.locked)).toBe(true);
    expect(items.filter((i) => i.type === 'stairs')).toHaveLength(2);
  });

  it('places the two middle façade columns at 3.03 and 5.94 from the left corner', () => {
    const facade = Object.values(plan.items).filter((i) => i.type === 'column' && Math.abs(i.y - (25.55 - 0.15)) < 1e-6);
    const xs = facade.map((c) => c.x).sort((a, b) => a - b);
    expect(xs[1]).toBeCloseTo(3.03);
    expect(xs[2]).toBeCloseTo(5.935);
  });

  it('has three façade shutters with glass, door, glass behind them', () => {
    const shutters = Object.values(plan.openings).filter((o) => o.kind === 'shutter');
    expect(shutters.map((s) => s.infill).sort()).toEqual(['door', 'glass', 'glass']);
    expect(shutters.map((s) => s.width).sort()).toEqual([2.7, 2.7, 2.75]);
  });

  it('forms the main space and the enclosed staircase as rooms', () => {
    const rooms = findRooms(plan);
    expect(rooms).toHaveLength(2);
    const stair = rooms.reduce((a, b) => (a.area < b.area ? a : b));
    expect(stair.area).toBeCloseTo(3.5 * 2.4, 1);
  });

  it('has four windows and the staircase door on the left wall', () => {
    const kinds = Object.values(plan.openings).map((o) => o.kind);
    expect(kinds.filter((k) => k === 'window')).toHaveLength(4);
    expect(kinds.filter((k) => k === 'door')).toHaveLength(1);
  });
});
