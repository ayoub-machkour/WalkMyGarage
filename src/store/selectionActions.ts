import { addItems, duplicateItems } from '../model/items';
import { newId } from '../model/ids';
import type { Item } from '../model/types';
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

/** Objects set aside by Ctrl+C, and how many times they have been pasted (each paste lands a bit further on). */
let clipboard: { items: Item[]; pastes: number } = { items: [], pastes: 0 };
const PASTE_STEP = 0.3;

/** Remember the selected objects so Ctrl+V can add copies of them. */
export function copySelection(): boolean {
  const store = usePlanStore.getState();
  const items = selectedIds(store, 'item').flatMap((id) => store.plan.items[id] ?? []);
  if (items.length === 0) return false;
  clipboard = { items, pastes: 0 };
  return true;
}

/** Add copies of the copied objects (one undo step) and select them. */
export function pasteClipboard(): void {
  if (clipboard.items.length === 0) return;
  clipboard.pastes += 1;
  const offset = PASTE_STEP * clipboard.pastes;
  const copies = clipboard.items.map((item) => ({ ...item, id: newId('i'), x: item.x + offset, y: item.y + offset }));
  usePlanStore.getState().apply((p) => addItems(p, copies));
  usePlanStore.getState().selectMany('item', copies.map((c) => c.id));
}

/** Forget the copied objects. */
export function clearClipboard(): void {
  clipboard = { items: [], pastes: 0 };
}
