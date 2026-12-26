import { alignItem } from '../../geometry/guides';
import { pickInRect } from '../../geometry/marquee';
import { findRooms } from '../../geometry/rooms';
import { hitTest } from '../../geometry/hitTest';
import { snapPoint, snapToGrid } from '../../geometry/snap';
import { distance, dot, perp, scale, sub } from '../../geometry/vec';
import { cropHandlePoint } from '../layers/CropLayer';
import { CROP_SIDES, setCrop, type CropSide } from '../../model/crop';
import { lockedNodeIds } from '../../model/locks';
import { moveItem, moveItemsBy, updateItem } from '../../model/items';
import { offsetOf, updateOpening } from '../../model/openings';
import { wallDirection } from '../../model/queries';
import type { Id, Plan, Vec2 } from '../../model/types';
import { mergeIfOverlapping, moveNode, moveNodes } from '../../model/walls';
import { selectedIds, usePlanStore } from '../../store/planStore';
import { useEditorStore } from '../editorStore';
import { rotationHandle, rotationTowards } from '../itemHandles';
import { pan } from '../viewport';

import type { ToolHandler } from './types';

/** Cropping snaps to 5 cm unless Shift is held. */
const CROP_STEP = 0.05;
/** Rotation snaps to 15° unless Shift is held. */
const ROTATION_STEP = Math.PI / 12;
/** How close (in screen pixels) an edge or centre must come to align with another. */
const GUIDE_PX = 8;

type Drag =
  | { kind: 'node'; id: Id }
  | { kind: 'item'; id: Id; grab: Vec2 }
  | { kind: 'items'; ids: Id[]; base: Plan; origin: Vec2 }
  | { kind: 'rotate'; id: Id }
  | { kind: 'wall'; id: Id; base: Plan; origin: Vec2 }
  | { kind: 'opening'; id: Id }
  | { kind: 'crop'; id: Id; side: CropSide }
  | { kind: 'marquee'; from: Vec2 }
  | { kind: 'pan'; last: Vec2 };

/**
 * Select and drag corners, walls (perpendicular slide), openings and objects; pan on empty space.
 * Shift-click adds walls or objects to the selection, Shift-drag on empty space picks everything
 * in a rectangle; dragging one of several selected objects moves them all.
 */
export function createSelectTool(): ToolHandler {
  let drag: Drag | null = null;
  let screenLast: Vec2 | null = null;

  return {
    onDown(input) {
      if (input.button !== 0) return;
      const store = usePlanStore.getState();
      const vp = useEditorStore.getState().viewport;
      useEditorStore.getState().patch({ notice: null });
      const sel = store.selection;
      const cropId = useEditorStore.getState().cropItem;
      if (cropId) {
        const target = store.plan.items[cropId];
        const side =
          target && sel?.kind === 'item' && sel.id === cropId
            ? CROP_SIDES.find((s) => distance(cropHandlePoint(target, s), input.point) <= input.radius * 1.6)
            : undefined;
        if (side) {
          store.begin();
          drag = { kind: 'crop', id: cropId, side };
          return;
        }
        useEditorStore.getState().patch({ cropItem: null, notice: null });
      }
      if (sel?.kind === 'item' && store.group.length === 0) {
        const item = store.plan.items[sel.id];
        if (item && !item.locked && distance(rotationHandle(item, vp.scale), input.point) <= input.radius * 1.4) {
          store.begin();
          drag = { kind: 'rotate', id: item.id };
          return;
        }
      }
      const hit = hitTest(store.plan, input.point, input.radius);
      screenLast = { x: input.point.x * vp.scale + vp.ox, y: input.point.y * vp.scale + vp.oy };
      if (input.free && (hit.kind === 'wall' || hit.kind === 'item')) {
        store.toggleSelect(hit.kind, hit.id);
        return;
      }
      if (hit.kind === 'item') {
        const ids = selectedIds(store, 'item');
        if (ids.length > 1 && ids.includes(hit.id)) {
          store.begin();
          drag = { kind: 'items', ids, base: store.plan, origin: input.point };
          return;
        }
      }
      if (hit.kind === 'wall' && store.plan.walls[hit.id]?.locked) {
        useEditorStore.getState().patch({ notice: 'This wall is fixed. Untick "Fixed" in the panel to move or change it.' });
      }
      if (hit.kind === 'node' && lockedNodeIds(store.plan).has(hit.id)) {
        useEditorStore.getState().patch({ notice: 'This corner belongs to a fixed wall, so it stays where it is.' });
      }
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
            useEditorStore.getState().patch({ notice: 'This object is locked. Untick "Locked" in the panel to move it.' });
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
          if (input.free) {
            drag = { kind: 'marquee', from: input.point };
            break;
          }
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
          if (input.free) {
            editor.patch({ guides: [] });
            store.preview((p) => moveItem(p, id, target));
            break;
          }
          // Align with other objects and wall faces first; the grid only rules the free axes.
          const aligned = alignItem(store.plan, store.plan.items[id]!, target, GUIDE_PX / editor.viewport.scale);
          const grid2 = snapToGrid(target, grid);
          const at = { x: aligned.snappedX ? aligned.at.x : grid2.x, y: aligned.snappedY ? aligned.at.y : grid2.y };
          editor.patch({ guides: aligned.guides });
          store.preview((p) => moveItem(p, id, at));
          break;
        }
        case 'items': {
          const { ids, base, origin } = drag;
          const raw = sub(input.point, origin);
          const delta = input.free ? raw : snapToGrid(raw, grid);
          store.preview((p) => moveItemsBy(p, base, ids, delta));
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
        case 'crop': {
          const { id, side } = drag;
          const item = store.plan.items[id]!;
          const cos = Math.cos(item.rotation);
          const sin = Math.sin(item.rotation);
          const dx = input.point.x - item.x;
          const dy = input.point.y - item.y;
          const lx = dx * cos + dy * sin;
          const lz = -dx * sin + dy * cos;
          const raw = { left: lx + item.width / 2, right: item.width / 2 - lx, back: lz + item.depth / 2, front: item.depth / 2 - lz }[side];
          const amount = Math.max(0, input.free ? raw : Math.round(raw / CROP_STEP) * CROP_STEP);
          store.preview((p) => setCrop(p, id, { [side]: amount }));
          break;
        }
        case 'marquee':
          editor.patch({ marquee: { a: drag.from, b: input.point } });
          break;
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

    onUp(input) {
      const store = usePlanStore.getState();
      if (drag?.kind === 'marquee') {
        const picked = pickInRect(store.plan, drag.from, input.point);
        if (picked) store.selectMany(picked.kind, picked.ids);
        else store.select(null);
        useEditorStore.getState().patch({ marquee: null });
        drag = null;
        return;
      }
      if (drag?.kind === 'node') {
        const id = drag.id;
        store.preview((p) => (p.nodes[id] ? mergeIfOverlapping(p, id) : p));
      }
      if (drag && drag.kind !== 'pan') store.commit();
      drag = null;
      screenLast = null;
      useEditorStore.getState().patch({ guides: [] });
    },

    onCancel() {
      this.onInterrupt?.();
    },

    onInterrupt() {
      if (drag && drag.kind !== 'pan' && drag.kind !== 'marquee') usePlanStore.getState().commit();
      useEditorStore.getState().patch({ marquee: null });
      drag = null;
      screenLast = null;
      useEditorStore.getState().patch({ guides: [] });
    },
  };
}
