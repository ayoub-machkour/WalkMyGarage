import { snapPoint } from '../../geometry/snap';
import { add, distance, normalize, scale, sub } from '../../geometry/vec';
import type { Vec2 } from '../../model/types';
import { addWall } from '../../model/walls';
import { usePlanStore } from '../../store/planStore';
import { useEditorStore } from '../editorStore';
import { parseTypedSegment, TYPED_CHARS } from '../typedInput';
import type { PointerInput, ToolHandler } from './types';

function snap(input: PointerInput) {
  const { plan } = usePlanStore.getState();
  const { chainStart } = useEditorStore.getState();
  return snapPoint(plan, input.point, {
    grid: plan.settings.gridSize,
    radius: input.radius,
    from: chainStart ?? undefined,
    enabled: !input.free,
  });
}

/** Commit one wall segment and continue the chain from its end (or stop on a closed loop). */
function placeTo(end: Vec2, closesOnExisting: boolean) {
  const editor = useEditorStore.getState();
  const start = editor.chainStart;
  if (!start) return;
  if (distance(start, end) > 0.01) usePlanStore.getState().apply((p) => addWall(p, start, end).plan);
  editor.patch({ chainStart: closesOnExisting ? null : end, typed: '' });
}

export function createWallTool(): ToolHandler {
  return {
    onMove(input) {
      const s = snap(input);
      useEditorStore.getState().patch({ cursor: s.point, snapKind: s.kind });
    },
    onDown(input) {
      if (input.button === 2) return this.onCancel?.();
      const s = snap(input);
      const editor = useEditorStore.getState();
      if (!editor.chainStart) {
        editor.patch({ chainStart: s.point, cursor: s.point, typed: '' });
        return;
      }
      placeTo(s.point, s.kind === 'node' && distance(s.point, editor.chainStart) > 0.01);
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
      if (event.key === 'Enter') {
        const seg = parseTypedSegment(editor.typed);
        if (!seg) return true;
        const start = editor.chainStart;
        const dir =
          seg.angle !== undefined
            ? { x: Math.cos(seg.angle), y: Math.sin(seg.angle) }
            : normalize(sub(editor.cursor ?? add(start, { x: 1, y: 0 }), start));
        if (dir.x === 0 && dir.y === 0) return true;
        const end = add(start, scale(dir, seg.length));
        placeTo(end, false);
        editor.patch({ cursor: end });
        return true;
      }
      return false;
    },
    onCancel() {
      useEditorStore.getState().patch({ chainStart: null, typed: '' });
    },
  };
}
