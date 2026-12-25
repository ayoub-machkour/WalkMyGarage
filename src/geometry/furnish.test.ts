import { addItem, createItem, itemCorners } from '../model/items';
import { emptyPlan } from '../model/defaults';
import { planFromLoop, rect } from '../test/fixtures';
import { DEFAULT_FURNISH, furnishArea, rectangleArea, tableSet } from './furnish';
import { findRooms } from './rooms';

const tables = <T extends { type: string }>(items: T[]) => items.filter((i) => i.type.startsWith('table'));

describe('table sets', () => {
  it('turns every chair to face its table', () => {
    const set = tableSet('square-4', { x: 0, y: 0 });
    const [, ...chairs] = set;
    expect(chairs).toHaveLength(4);
    for (const c of chairs) {
      // The chair front is local +y: (-sin r, cos r) in plan coordinates.
      const front = { x: -Math.sin(c.rotation), y: Math.cos(c.rotation) };
      const toTable = { x: -c.x, y: -c.y };
      expect(front.x * toTable.x + front.y * toTable.y).toBeGreaterThan(0);
    }
  });
});

describe('furnishing an area', () => {
  it('fills a room with whole sets, inside the walls, with aisles between them', () => {
    const plan = planFromLoop(rect(10, 8));
    const room = findRooms(plan)[0]!;
    const items = furnishArea(plan, room.inner, DEFAULT_FURNISH);
    expect(tables(items).length).toBeGreaterThanOrEqual(6);
    expect(items.length % 5).toBe(0);
    for (const item of items) {
      for (const c of itemCorners(item)) {
        expect(c.x).toBeGreaterThan(0.1);
        expect(c.x).toBeLessThan(9.9);
        expect(c.y).toBeGreaterThan(0.1);
        expect(c.y).toBeLessThan(7.9);
      }
    }
    const [a, b] = tables(items);
    // Two table centres in a row are at least one set plus an aisle apart.
    expect(Math.abs(a!.x - b!.x)).toBeGreaterThan(1.5 + 0.9 - 1e-6);
  });

  it('stops at the requested number of sets, as for a four-table patio', () => {
    const area = rectangleArea({ x: 0, y: 0 }, { x: 12, y: 3 });
    const items = furnishArea(emptyPlan(), area, { ...DEFAULT_FURNISH, style: 'round-4', count: 4 });
    expect(tables(items)).toHaveLength(4);
  });

  it('leaves room around existing objects such as a column', () => {
    const area = rectangleArea({ x: 0, y: 0 }, { x: 2.2, y: 2.2 });
    expect(tables(furnishArea(emptyPlan(), area, DEFAULT_FURNISH))).toHaveLength(1);
    const withColumn = addItem(emptyPlan(), createItem('column', { x: 1.1, y: 1.1 }));
    expect(furnishArea(withColumn, area, DEFAULT_FURNISH)).toEqual([]);
  });

  it('places nothing where a set cannot fit', () => {
    expect(furnishArea(emptyPlan(), rectangleArea({ x: 0, y: 0 }, { x: 1, y: 1 }), DEFAULT_FURNISH)).toEqual([]);
  });
});
