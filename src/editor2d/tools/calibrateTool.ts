import { useEditorStore } from '../editorStore';
import type { ToolHandler } from './types';

/** Pick two points on the underlay; the panel then asks for their real distance. */
export function createCalibrateTool(): ToolHandler {
  return {
    onMove({ point }) {
      useEditorStore.getState().patch({ cursor: point });
    },
    onDown({ point, button }) {
      if (button !== 0) return;
      const editor = useEditorStore.getState();
      const pts = editor.calibration.length >= 2 ? [] : editor.calibration;
      editor.patch({ calibration: [...pts, point] });
    },
    onCancel() {
      useEditorStore.getState().patch({ calibration: [] });
    },
  };
}
