import { useEffect } from 'react';
import { useEditorStore } from '../editor2d/editorStore';
import { deleteItem, moveItem, moveItemsBy, rotateItem } from '../model/items';
import { NUDGE_COARSE, NUDGE_FINE, nudgeOpening, nudgeWalls } from '../model/nudge';
import { deleteOpening } from '../model/openings';
import { deleteWall } from '../model/walls';
import { selectedIds, usePlanStore, type GroupKind, type Tool } from '../store/planStore';
import { copySelection, duplicateSelection, pasteClipboard, selectAllItems } from '../store/selectionActions';
import { useViewStore } from '../view3d/viewStore';
import { isTyping } from './isTyping';

const TOOL_KEYS: Record<string, Tool> = { v: 'select', r: 'rect', b: 'block', t: 'tables', w: 'wall', d: 'door', n: 'window', g: 'shutter', m: 'measure' };

const ROTATE_STEP = Math.PI / 12;
const NUDGE: Record<string, [number, number]> = { arrowleft: [-1, 0], arrowright: [1, 0], arrowup: [0, -1], arrowdown: [0, 1] };

/** Arrow key move: 1 cm, or 10 cm with Shift. */
function nudgeDelta(e: KeyboardEvent): { x: number; y: number } | null {
  const dir = NUDGE[e.key.toLowerCase()];
  if (!dir) return null;
  const step = e.shiftKey ? NUDGE_COARSE : NUDGE_FINE;
  return { x: dir[0] * step, y: dir[1] * step };
}

/** Q/E rotate 15°, arrows nudge 1 cm (10 cm with Shift), Ctrl+D duplicates, Ctrl+C / Ctrl+V copy and paste. */
function handleItemKey(e: KeyboardEvent, id: string): boolean {
  const store = usePlanStore.getState();
  const key = e.key.toLowerCase();
  if ((e.ctrlKey || e.metaKey) && key === 'd') {
    duplicateSelection();
    return true;
  }
  if (e.ctrlKey || e.metaKey || e.altKey) return false;
  if (key === 'q' || key === 'e') {
    store.apply((p) => rotateItem(p, id, key === 'q' ? -ROTATE_STEP : ROTATE_STEP));
    return true;
  }
  const delta = nudgeDelta(e);
  const item = store.plan.items[id]!;
  if (delta && !item.locked) {
    store.apply((p) => moveItem(p, id, { x: item.x + delta.x, y: item.y + delta.y }));
    return true;
  }
  return false;
}

/** Several walls or objects selected: Delete removes them all, arrows nudge them all. */
function handleGroupKey(e: KeyboardEvent, kind: GroupKind): boolean {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd' && kind === 'item') {
    duplicateSelection();
    return true;
  }
  if (e.ctrlKey || e.metaKey || e.altKey) return false;
  const store = usePlanStore.getState();
  const ids = selectedIds(store, kind);
  const key = e.key.toLowerCase();
  if (key === 'delete' || key === 'backspace') {
    store.apply((p) => ids.reduce((acc, id) => (kind === 'item' ? deleteItem(acc, id) : deleteWall(acc, id)), p));
    return true;
  }
  const delta = nudgeDelta(e);
  if (!delta) return false;
  store.apply((p) => (kind === 'item' ? moveItemsBy(p, p, ids, delta) : nudgeWalls(p, ids, delta)));
  return true;
}

/** Global keyboard shortcuts. Tool-specific keys (typed lengths) are handled by the tools first. */
export function useShortcuts() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // Walking uses W/A/S/D and the arrows itself, and the tour uses Space.
      const view = useViewStore.getState();
      if (isTyping(e.target) || e.defaultPrevented || view.walking || view.touring) return;
      const store = usePlanStore.getState();
      const editor = useEditorStore.getState();
      const key = e.key.toLowerCase();
      if ((e.ctrlKey || e.metaKey) && key === 'z') {
        e.preventDefault();
        return e.shiftKey ? store.redo() : store.undo();
      }
      if ((e.ctrlKey || e.metaKey) && key === 'y') {
        e.preventDefault();
        return store.redo();
      }
      if ((e.ctrlKey || e.metaKey) && key === 'c') {
        if (copySelection()) e.preventDefault();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && key === 'v') {
        e.preventDefault();
        return pasteClipboard();
      }
      if ((e.ctrlKey || e.metaKey) && key === 'a') {
        e.preventDefault();
        return selectAllItems();
      }
      const sel = store.selection;
      if (store.group.length > 0 && sel && (sel.kind === 'item' || sel.kind === 'wall')) {
        if (handleGroupKey(e, sel.kind)) return e.preventDefault();
      } else if (sel?.kind === 'item' && store.plan.items[sel.id]) {
        if (handleItemKey(e, sel.id)) return e.preventDefault();
      } else if (sel?.kind === 'wall' && store.plan.walls[sel.id] && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const delta = nudgeDelta(e);
        if (delta) {
          store.apply((p) => nudgeWalls(p, [sel.id], delta));
          return e.preventDefault();
        }
      } else if (sel?.kind === 'opening' && store.plan.openings[sel.id] && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const delta = nudgeDelta(e);
        if (delta) {
          store.apply((p) => nudgeOpening(p, sel.id, delta));
          return e.preventDefault();
        }
      }
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (key === 'escape') {
        if (store.tool !== 'select' && !editor.chainStart) store.setTool('select');
        editor.resetTransient();
        return;
      }
      if (key === 'delete' || key === 'backspace') {
        if (sel?.kind === 'item') store.apply((p) => deleteItem(p, sel.id));
        if (sel?.kind === 'wall') store.apply((p) => deleteWall(p, sel.id));
        if (sel?.kind === 'opening') store.apply((p) => deleteOpening(p, sel.id));
        return;
      }
      if (key === 'f') return editor.patch({ fitNonce: editor.fitNonce + 1 });
      const tool = TOOL_KEYS[key];
      if (tool && !editor.chainStart) store.setTool(tool);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
}
