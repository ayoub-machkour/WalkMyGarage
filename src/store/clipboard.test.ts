import { beforeEach, describe, expect, it } from 'vitest';
import { emptyPlan } from '../model/defaults';
import { addItem, createItem, deleteItem } from '../model/items';
import { clearClipboard, copySelection, pasteClipboard } from './selectionActions';
import { usePlanStore } from './planStore';

const items = () => Object.values(usePlanStore.getState().plan.items);

describe('copy and paste', () => {
  beforeEach(() => {
    clearClipboard();
    let plan = addItem(emptyPlan(), createItem('table-round', { x: 2, y: 2 }, 'a'));
    plan = addItem(plan, createItem('chair', { x: 4, y: 2 }, 'b'));
    usePlanStore.getState().load(plan);
  });

  it('pastes a copy of the selected object, selected and offset', () => {
    usePlanStore.getState().select({ kind: 'item', id: 'a' });
    expect(copySelection()).toBe(true);
    pasteClipboard();
    expect(items()).toHaveLength(3);
    const copy = items().find((i) => i.id !== 'a' && i.id !== 'b')!;
    expect(copy.type).toBe('table-round');
    expect(copy.x).toBeCloseTo(2.3);
    expect(usePlanStore.getState().selection).toEqual({ kind: 'item', id: copy.id });
  });

  it('each paste lands further on, and a single undo removes one paste', () => {
    usePlanStore.getState().select({ kind: 'item', id: 'a' });
    copySelection();
    pasteClipboard();
    pasteClipboard();
    const xs = items().filter((i) => i.type === 'table-round').map((i) => i.x.toFixed(2));
    expect(xs).toEqual(['2.00', '2.30', '2.60']);
    usePlanStore.getState().undo();
    expect(items()).toHaveLength(3);
  });

  it('still pastes after the original was deleted, and does nothing without a copy', () => {
    pasteClipboard();
    expect(items()).toHaveLength(2);
    usePlanStore.getState().select({ kind: 'item', id: 'b' });
    copySelection();
    usePlanStore.getState().apply((p) => deleteItem(p, 'b'));
    pasteClipboard();
    expect(items().some((i) => i.type === 'chair')).toBe(true);
  });
});
