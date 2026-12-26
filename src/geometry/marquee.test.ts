import { describe, expect, it } from 'vitest';
import { emptyPlan } from '../model/defaults';
import { addItem, createItem, duplicateItems } from '../model/items';
import { addWall } from '../model/walls';
import { pickInRect } from './marquee';

describe('pickInRect', () => {
  const base = addItem(addItem(emptyPlan(), createItem('chair', { x: 1, y: 1 }, 'a')), createItem('chair', { x: 5, y: 5 }, 'b'));

  it('selects the objects whose centre is inside', () => {
    expect(pickInRect(base, { x: 0, y: 0 }, { x: 2, y: 2 })).toEqual({ kind: 'item', ids: ['a'] });
    expect(pickInRect(base, { x: 6, y: 6 }, { x: 0, y: 0 })?.ids.sort()).toEqual(['a', 'b']);
  });

  it('falls back to walls fully inside, and to nothing', () => {
    const plan = addWall(emptyPlan(), { x: 1, y: 1 }, { x: 3, y: 1 }).plan;
    expect(pickInRect(plan, { x: 0, y: 0 }, { x: 4, y: 2 })?.kind).toBe('wall');
    expect(pickInRect(plan, { x: 0, y: 0 }, { x: 2, y: 2 })).toBeNull();
  });
});

describe('duplicateItems', () => {
  it('copies every object with a new id and an offset, leaving the originals', () => {
    const plan = addItem(addItem(emptyPlan(), createItem('chair', { x: 1, y: 1 }, 'a')), createItem('table-square', { x: 2, y: 2 }, 'b'));
    const out = duplicateItems(plan, ['a', 'b']);
    expect(Object.keys(out.plan.items)).toHaveLength(4);
    expect(out.ids).toHaveLength(2);
    expect(out.plan.items[out.ids[0]!]).toMatchObject({ type: 'chair', x: 1.3, y: 1.3 });
    expect(out.plan.items.a).toEqual(plan.items.a);
  });
});
