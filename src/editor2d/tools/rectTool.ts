import { snapPoint } from '../../geometry/snap';
import { furnishArea, rectangleArea } from '../../geometry/furnish';
import { addItem, addItems, createItem } from '../../model/items';
import { furnishMessage } from '../../ui/furnish/FurnishControls';
import { useFurnishStore } from '../../ui/furnish/furnishStore';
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

type Place = (p1: Vec2, p2: Vec2) => void;

/** Four walls around the rectangle. */
const placeRoom: Place = (p1, p2) => usePlanStore.getState().apply((p) => addRectangle(p, p1, p2));

/** Smallest block side, so a stray click does not leave an invisible sliver. */
const MIN_BLOCK = 0.05;

/** A solid block on the rectangle (extruded later with its Height), selected for editing. */
const placeBlock: Place = (p1, p2) => {
  const width = Math.abs(p2.x - p1.x);
  const depth = Math.abs(p2.y - p1.y);
  if (width < MIN_BLOCK || depth < MIN_BLOCK) return;
  const item = { ...createItem('block', { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 }), width, depth };
  const store = usePlanStore.getState();
  store.apply((p) => addItem(p, item));
  store.select({ kind: 'item', id: item.id });
  useEditorStore.getState().patch({ extrudeItem: item.id });
};

/** Table sets laid out inside the rectangle (a terrace, a corner of a room). */
const placeTables: Place = (p1, p2) => {
  const store = usePlanStore.getState();
  const options = useFurnishStore.getState().options;
  const items = furnishArea(store.plan, rectangleArea(p1, p2), options);
  store.apply((p) => addItems(p, items));
  const sets = items.filter((i) => i.type.startsWith('table')).length;
  useEditorStore.getState().patch({ notice: furnishMessage(sets) });
};

const PLACE: Record<'room' | 'block' | 'tables', Place> = { room: placeRoom, block: placeBlock, tables: placeTables };

/**
 * Draws a rectangle: click two corners, or click one and type "WxD" + Enter.
 * The room tool builds four walls on it, the block tool a solid object (like an extruded
 * sketch), the tables tool fills it with table sets.
 */
export function createRectTool(shape: keyof typeof PLACE = 'room'): ToolHandler {
  const place: Place = (p1, p2) => {
    PLACE[shape](p1, p2);
    useEditorStore.getState().patch({ chainStart: null, typed: '' });
    usePlanStore.getState().setTool('select');
  };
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
