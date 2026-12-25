import { exteriorSide } from '../../geometry/derive';
import { addOpening, updateOpening } from '../../model/openings';
import { findWallNear } from '../../model/queries';
import type { OpeningKind } from '../../model/types';
import { usePlanStore } from '../../store/planStore';
import { useEditorStore } from '../editorStore';
import type { ToolHandler } from './types';

/** Places doors or windows on the wall under the cursor. */
export function createOpeningTool(kind: OpeningKind): ToolHandler {
  return {
    onMove({ point, radius }) {
      const hit = findWallNear(usePlanStore.getState().plan, point, radius * 2);
      useEditorStore.getState().patch({ cursor: point, ghost: hit ? { wallId: hit.wall.id, offset: hit.offset } : null });
    },
    onDown({ button }) {
      if (button !== 0) return;
      const ghost = useEditorStore.getState().ghost;
      if (!ghost) return;
      const store = usePlanStore.getState();
      let createdId: string | null = null;
      store.apply((p) => {
        const before = new Set(Object.keys(p.openings));
        const next = addOpening(p, ghost.wallId, kind, ghost.offset);
        createdId = Object.keys(next.openings).find((id) => !before.has(id)) ?? null;
        // Shutters mount on the street side of exterior walls.
        if (kind === 'shutter' && createdId && exteriorSide(next, ghost.wallId) < 0) {
          return updateOpening(next, createdId, { flip: true });
        }
        return next;
      });
      if (createdId) store.select({ kind: 'opening', id: createdId });
    },
    onCancel() {
      useEditorStore.getState().patch({ ghost: null });
    },
  };
}
