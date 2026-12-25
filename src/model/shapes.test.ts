import { findRooms } from '../geometry/rooms';
import { emptyPlan } from './defaults';
import { addRectangle } from './shapes';

describe('addRectangle', () => {
  it('creates a closed room', () => {
    const plan = addRectangle(emptyPlan(), { x: 0, y: 0 }, { x: 9, y: 16 });
    expect(Object.keys(plan.walls)).toHaveLength(4);
    expect(findRooms(plan)[0]!.area).toBeCloseTo(8.8 * 15.8);
  });

  it('ignores degenerate rectangles', () => {
    const plan = emptyPlan();
    expect(addRectangle(plan, { x: 0, y: 0 }, { x: 5, y: 0.05 })).toBe(plan);
  });
});
