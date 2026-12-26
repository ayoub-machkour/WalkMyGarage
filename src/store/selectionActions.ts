import { duplicateItems } from '../model/items';
import { selectedIds, usePlanStore } from './planStore';

/** Copy every selected object (one undo step) and select the copies. */
export function duplicateSelection(): void {
  const store = usePlanStore.getState();
  const ids = selectedIds(store, 'item');
  if (ids.length === 0) return;
  let copies: string[] = [];
  store.apply((p) => {
    const out = duplicateItems(p, ids);
    copies = out.ids;
    return out.plan;
  });
  usePlanStore.getState().selectMany('item', copies);
}

/** Select every object of the plan. */
export function selectAllItems(): void {
  const store = usePlanStore.getState();
  store.selectMany('item', Object.keys(store.plan.items));
}
