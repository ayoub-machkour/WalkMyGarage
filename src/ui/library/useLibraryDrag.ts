import { useEditorStore } from '../../editor2d/editorStore';
import { placeItemAt, planPointAt, viewCenter } from './placeItem';

const CLICK_SLOP_PX = 6;

/**
 * Pointer-based drag from a library card (works for mouse, pen and touch):
 * dropping over the plan places the item there; a simple tap places it in the
 * middle of the view.
 */
export function startLibraryDrag(type: string, event: React.PointerEvent) {
  event.preventDefault();
  const start = { x: event.clientX, y: event.clientY };
  let moved = false;
  const editor = useEditorStore.getState();

  const onMove = (e: PointerEvent) => {
    if (!moved && Math.hypot(e.clientX - start.x, e.clientY - start.y) < CLICK_SLOP_PX) return;
    moved = true;
    editor.patch({ dragging: { type, x: e.clientX, y: e.clientY } });
  };
  const finish = (e: PointerEvent, cancelled: boolean) => {
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('pointercancel', onCancel);
    useEditorStore.getState().patch({ dragging: null });
    if (cancelled) return;
    if (!moved) return placeItemAt(type, viewCenter());
    const at = planPointAt(e.clientX, e.clientY);
    if (at) placeItemAt(type, at);
  };
  const onUp = (e: PointerEvent) => finish(e, false);
  const onCancel = (e: PointerEvent) => finish(e, true);
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', onCancel);
}
