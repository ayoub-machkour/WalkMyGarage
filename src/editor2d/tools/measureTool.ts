import { hitTest } from '../../geometry/hitTest';
import { isMeasurable } from '../../geometry/measure';
import { usePlanStore } from '../../store/planStore';
import { useEditorStore } from '../editorStore';
import type { ToolHandler } from './types';

const EMPTY = { first: null, second: null } as const;

/** Click two things to read the distance between them; a third click starts a new measure. */
export function createMeasureTool(): ToolHandler {
  return {
    onMove({ point, radius }) {
      const plan = usePlanStore.getState().plan;
      useEditorStore.getState().patch({ cursor: point, hover: hitTest(plan, point, radius) });
    },
    onDown({ point, radius, button }) {
      if (button !== 0) return;
      const editor = useEditorStore.getState();
      const hit = hitTest(usePlanStore.getState().plan, point, radius);
      if (!isMeasurable(hit)) return editor.patch({ measure: EMPTY });
      const { first, second } = editor.measure;
      editor.patch({ measure: !first || second ? { first: hit, second: null } : { first, second: hit } });
    },
    onCancel() {
      useEditorStore.getState().patch({ measure: EMPTY });
    },
  };
}
