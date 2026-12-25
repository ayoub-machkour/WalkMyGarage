import { describe, expect, it } from 'vitest';
import { addItem, createItem, updateItem } from './items';
import { drawOrder, supportHeight } from './platform';
import { emptyPlan } from './defaults';

const base = { ...createItem('platform', { x: 2, y: 2 }, 'base'), width: 3, depth: 2, height: 0.3 };

describe('platform', () => {
  it('lifts floor-standing items whose centre is on it', () => {
    const table = createItem('table-square', { x: 2.5, y: 2.2 }, 't');
    expect(supportHeight(table, [base, table])).toBeCloseTo(0.3);
  });

  it('ignores items outside, wall-mounted items and other platforms', () => {
    const outside = createItem('table-square', { x: 6, y: 2 }, 'o');
    const tv = createItem('tv', { x: 2, y: 2 }, 'tv');
    const other = { ...createItem('platform', { x: 2, y: 2 }, 'p2'), height: 0.5 };
    expect(supportHeight(outside, [base, outside])).toBe(0);
    expect(supportHeight(tv, [base, tv])).toBe(0);
    expect(supportHeight(other, [base, other])).toBe(0);
  });

  it('follows the base height when it changes and uses the highest base', () => {
    let plan = addItem(addItem(emptyPlan(), base), createItem('chair', { x: 2, y: 2 }, 'c'));
    plan = updateItem(plan, 'base', { height: 0.6 });
    expect(supportHeight(plan.items.c!, Object.values(plan.items))).toBeCloseTo(0.6);
  });

  it('draws platforms first', () => {
    const chair = createItem('chair', { x: 2, y: 2 }, 'c');
    expect(drawOrder([chair, base]).map((i) => i.id)).toEqual(['base', 'c']);
  });
});
