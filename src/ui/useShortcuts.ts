import { useEffect } from 'react';
import { useEditorStore } from '../editor2d/editorStore';
import { deleteOpening } from '../model/openings';
import { deleteWall } from '../model/walls';
import { usePlanStore, type Tool } from '../store/planStore';

const TOOL_KEYS: Record<string, Tool> = { v: 'select', r: 'rect', w: 'wall', d: 'door', n: 'window' };

function isTyping(target: EventTarget | null): boolean {
  return target instanceof HTMLElement && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName);
}

/** Global keyboard shortcuts. Tool-specific keys (typed lengths) are handled by the tools first. */
export function useShortcuts() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (isTyping(e.target) || e.defaultPrevented) return;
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
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (key === 'escape') {
        if (store.tool !== 'select' && !editor.chainStart) store.setTool('select');
        editor.resetTransient();
        return;
      }
      if (key === 'delete' || key === 'backspace') {
        const sel = store.selection;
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
