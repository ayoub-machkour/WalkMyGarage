import { snapPoint } from '../../geometry/snap';
import { addRectangle } from '../../model/shapes';
import type { Vec2 } from '../../model/types';
import { usePlanStore } from '../../store/planStore';
import { useEditorStore } from '../editorStore';
import { parseRectSize, TYPED_CHARS } from '../typedInput';
import type { PointerInput, ToolHandler } from './types';

function snapped(input: PointerInput): Vec2 {
  const { plan } = usePlanStore.getState();
  return snapPoint(plan, input.point, { grid: plan.settings.gridSize, radius: input.radius, enabled: !input.free }).point;
}

function place(p1: Vec2, p2: Vec2) {
  usePlanStore.getState().apply((p) => addRectangle(p, p1, p2));
  useEditorStore.getState().patch({ chainStart: null, typed: '' });
  usePlanStore.getState().setTool('select');
}

/** Draws a closed rectangular room: click two corners, or type "WxD" + Enter. */
export function createRectTool(): ToolHandler {
  return {
    onMove(input) {
      useEditorStore.getState().patch({ cursor: snapped(input), snapKind: 'grid' });
    },
    onDown(input) {
      if (input.button === 2) return this.onCancel?.();
      const p = snapped(input);
      const start = useEditorStore.getState().chainStart;
      if (!start) useEditorStore.getState().patch({ chainStart: p, cursor: p, typed: '' });
      else place(start, p);
    },
    onKey(event) {
      const editor = useEditorStore.getState();
      if (!editor.chainStart) return false;
      if (TYPED_CHARS.test(event.key)) {
        editor.patch({ typed: editor.typed + event.key });
        return true;
      }
      if (event.key === 'Backspace') {
        editor.patch({ typed: editor.typed.slice(0, -1) });
        return true;
      }
      if (event.key !== 'Enter') return false;
      const size = parseRectSize(editor.typed);
      if (!size) return true;
      const start = editor.chainStart;
      const cursor = editor.cursor ?? { x: start.x + 1, y: start.y + 1 };
      const sx = cursor.x < start.x ? -1 : 1;
      const sy = cursor.y < start.y ? -1 : 1;
      place(start, { x: start.x + sx * size.width, y: start.y + sy * size.depth });
      return true;
    },
    onCancel() {
      useEditorStore.getState().patch({ chainStart: null, typed: '' });
    },
  };
}
