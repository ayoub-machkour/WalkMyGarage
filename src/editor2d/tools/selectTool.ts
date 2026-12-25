import { findRooms } from '../../geometry/rooms';
import { hitTest } from '../../geometry/hitTest';
import { snapPoint, snapToGrid } from '../../geometry/snap';
import { distance, dot, perp, scale, sub } from '../../geometry/vec';
import { moveItem, updateItem } from '../../model/items';
import { offsetOf, updateOpening } from '../../model/openings';
import { wallDirection } from '../../model/queries';
import type { Id, Plan, Vec2 } from '../../model/types';
import { mergeIfOverlapping, moveNode, moveNodes } from '../../model/walls';
import { usePlanStore } from '../../store/planStore';
import { useEditorStore } from '../editorStore';
import { rotationHandle, rotationTowards } from '../itemHandles';
import { pan } from '../viewport';

/** Rotation snaps to 15° unless Shift is held. */
const ROTATION_STEP = Math.PI / 12;
import type { ToolHandler } from './types';

type Drag =
  | { kind: 'node'; id: Id }
  | { kind: 'item'; id: Id; grab: Vec2 }
  | { kind: 'rotate'; id: Id }
  | { kind: 'wall'; id: Id; base: Plan; origin: Vec2 }
  | { kind: 'opening'; id: Id }
  | { kind: 'pan'; last: Vec2 };

/** Select and drag corners, walls (perpendicular slide) and openings; pan on empty space. */
export function createSelectTool(): ToolHandler {
  let drag: Drag | null = null;
  let screenLast: Vec2 | null = null;

  return {
    onDown(input) {
      if (input.button !== 0) return;
      const store = usePlanStore.getState();
      const vp = useEditorStore.getState().viewport;
      const sel = store.selection;
      if (sel?.kind === 'item') {
        const item = store.plan.items[sel.id];
        if (item && !item.locked && distance(rotationHandle(item, vp.scale), input.point) <= input.radius * 1.4) {
          store.begin();
          drag = { kind: 'rotate', id: item.id };
          return;
        }
      }
      const hit = hitTest(store.plan, input.point, input.radius);
      screenLast = { x: input.point.x * vp.scale + vp.ox, y: input.point.y * vp.scale + vp.oy };
      switch (hit.kind) {
        case 'node':
          store.select({ kind: 'node', id: hit.id });
          store.begin();
          drag = { kind: 'node', id: hit.id };
          break;
        case 'wall':
          store.select({ kind: 'wall', id: hit.id });
          store.begin();
          drag = { kind: 'wall', id: hit.id, base: store.plan, origin: input.point };
          break;
        case 'opening':
          store.select({ kind: 'opening', id: hit.id });
          store.begin();
          drag = { kind: 'opening', id: hit.id };
          break;
        case 'item': {
          store.select({ kind: 'item', id: hit.id });
          const item = store.plan.items[hit.id]!;
          if (item.locked) {
            drag = { kind: 'pan', last: screenLast };
            break;
          }
          store.begin();
          drag = { kind: 'item', id: hit.id, grab: sub(input.point, item) };
          break;
        }
        case 'room':
          store.select({ kind: 'room', id: hit.id });
          drag = { kind: 'pan', last: screenLast };
          break;
        case 'none':
          store.select(null);
          drag = { kind: 'pan', last: screenLast };
      }
    },

    onMove(input) {
      const store = usePlanStore.getState();
      const editor = useEditorStore.getState();
      if (!drag) {
        editor.patch({ hover: hitTest(store.plan, input.point, input.radius, findRooms(store.plan)), cursor: input.point });
        return;
      }
      const grid = store.plan.settings.gridSize;
      switch (drag.kind) {
        case 'node': {
          const id = drag.id;
          const s = snapPoint(store.plan, input.point, {
            grid,
            radius: input.radius,
            ignoreNodes: new Set([id]),
            enabled: !input.free,
          });
          editor.patch({ cursor: s.point, snapKind: s.kind });
          store.preview((p) => moveNode(p, id, s.point));
          break;
        }
        case 'wall': {
          const { base, id, origin } = drag;
          const wall = base.walls[id]!;
          const normal = perp(wallDirection(base, wall));
          const raw = dot(sub(input.point, origin), normal);
          const amount = input.free ? raw : Math.round(raw / grid) * grid;
          store.preview(() => moveNodes(base, [wall.a, wall.b], scale(normal, amount)));
          break;
        }
        case 'item': {
          const { id, grab } = drag;
          const target = sub(input.point, grab);
          const at = input.free ? target : snapToGrid(target, grid);
          store.preview((p) => moveItem(p, id, at));
          break;
        }
        case 'rotate': {
          const id = drag.id;
          const item = store.plan.items[id]!;
          const rotation = rotationTowards(item, input.point, input.free ? 0 : ROTATION_STEP);
          store.preview((p) => updateItem(p, id, { rotation }));
          break;
        }
        case 'opening': {
          const id = drag.id;
          const opening = store.plan.openings[id]!;
          const offset = offsetOf(store.plan, opening.wallId, input.free ? input.point : snapToGrid(input.point, grid));
          store.preview((p) => updateOpening(p, id, { offset }));
          break;
        }
        case 'pan': {
          const vp = editor.viewport;
          const screen = { x: input.point.x * vp.scale + vp.ox, y: input.point.y * vp.scale + vp.oy };
          const last = screenLast ?? screen;
          editor.patch({ viewport: pan(vp, screen.x - last.x, screen.y - last.y) });
          // After panning, the same screen point maps to a new plan point; keep tracking in screen space.
          screenLast = screen;
          break;
        }
      }
    },

    onUp() {
      const store = usePlanStore.getState();
      if (drag?.kind === 'node') {
        const id = drag.id;
        store.preview((p) => (p.nodes[id] ? mergeIfOverlapping(p, id) : p));
      }
      if (drag && drag.kind !== 'pan') store.commit();
      drag = null;
      screenLast = null;
    },

    onCancel() {
      this.onInterrupt?.();
    },

    onInterrupt() {
      if (drag && drag.kind !== 'pan') usePlanStore.getState().commit();
      drag = null;
      screenLast = null;
    },
  };
}
