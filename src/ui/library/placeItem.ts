import { useEditorStore } from '../../editor2d/editorStore';
import { toPlan } from '../../editor2d/viewport';
import { snapToGrid } from '../../geometry/snap';
import { addItem, createItem } from '../../model/items';
import type { Vec2 } from '../../model/types';
import { usePlanStore } from '../../store/planStore';

export const PLAN_SVG_SELECTOR = 'svg[aria-label="2D plan editor"]';

/** Add a catalog item at a plan point (snapped to the grid) and select it. */
export function placeItemAt(type: string, at: Vec2) {
  const store = usePlanStore.getState();
  const item = createItem(type, snapToGrid(at, store.plan.settings.gridSize));
  store.apply((p) => addItem(p, item));
  store.setTool('select');
  store.select({ kind: 'item', id: item.id });
}

/** Plan point under a client position, or null when it is not over the 2D plan. */
export function planPointAt(clientX: number, clientY: number): Vec2 | null {
  const svg = document.querySelector(PLAN_SVG_SELECTOR);
  if (!svg) return null;
  const r = svg.getBoundingClientRect();
  if (clientX < r.left || clientX > r.right || clientY < r.top || clientY > r.bottom) return null;
  return toPlan(useEditorStore.getState().viewport, { x: clientX - r.left, y: clientY - r.top });
}

/** Plan point at the centre of the 2D view. */
export function viewCenter(): Vec2 {
  const svg = document.querySelector(PLAN_SVG_SELECTOR);
  const r = svg?.getBoundingClientRect() ?? { width: 0, height: 0 };
  return toPlan(useEditorStore.getState().viewport, { x: r.width / 2, y: r.height / 2 });
}
