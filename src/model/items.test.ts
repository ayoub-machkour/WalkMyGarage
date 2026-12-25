import { emptyPlan } from './defaults';
import { addItem, createItem, deleteItem, duplicateItem, itemContains, itemCorners, rotateItem, updateItem } from './items';

describe('items', () => {
  it('creates items with catalog defaults; columns can be moved right away', () => {
    const column = createItem('column', { x: 1, y: 2 });
    expect(column).toMatchObject({ x: 1, y: 2, width: 0.25, locked: false });
    expect(createItem('tv', { x: 0, y: 0 }).elevation).toBe(2);
  });

  it('adds, updates, rotates, duplicates and deletes', () => {
    let plan = addItem(emptyPlan(), createItem('chair', { x: 0, y: 0 }, 'c1'));
    plan = updateItem(plan, 'c1', { width: -1 });
    expect(plan.items.c1!.width).toBe(0.02);
    plan = rotateItem(plan, 'c1', -Math.PI / 2);
    expect(plan.items.c1!.rotation).toBeCloseTo((3 * Math.PI) / 2);
    plan = duplicateItem(plan, 'c1', 'c2');
    expect(plan.items.c2!.x).toBeCloseTo(0.3);
    plan = deleteItem(plan, 'c1');
    expect(Object.keys(plan.items)).toEqual(['c2']);
  });

  it('computes rotated footprints and hit tests', () => {
    const table = { ...createItem('table-long', { x: 5, y: 5 }), rotation: Math.PI / 2 };
    const xs = itemCorners(table).map((p) => +p.x.toFixed(6));
    expect(Math.max(...xs) - Math.min(...xs)).toBeCloseTo(0.8);
    expect(itemContains(table, { x: 5, y: 5.7 })).toBe(true);
    expect(itemContains(table, { x: 5.7, y: 5 })).toBe(false);
    const round = createItem('table-round', { x: 0, y: 0 });
    expect(itemContains(round, { x: 0.34, y: 0 })).toBe(true);
    expect(itemContains(round, { x: 0.3, y: 0.3 })).toBe(false);
  });
});
