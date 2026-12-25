import { addItem, createItem } from '../model/items';
import { emptyPlan } from '../model/defaults';
import { deleteWall } from '../model/walls';
import { planFromLoop, rect } from '../test/fixtures';
import { createPlanStore, selectedIds } from './planStore';
import { usePlanStore } from './planStore';
import { useEditorStore } from '../editor2d/editorStore';
import { createSelectTool } from '../editor2d/tools/selectTool';

describe('shift multi-selection', () => {
  it('adds, removes and promotes walls of one kind', () => {
    const store = createPlanStore(planFromLoop(rect(4, 3)));
    const [a, b, c] = Object.keys(store.getState().plan.walls);
    const s = store.getState;
    s().toggleSelect('wall', a!);
    s().toggleSelect('wall', b!);
    s().toggleSelect('wall', c!);
    expect(selectedIds(s(), 'wall')).toEqual([a, b, c]);
    s().toggleSelect('wall', b!);
    expect(selectedIds(s(), 'wall')).toEqual([a, c]);
    s().toggleSelect('wall', a!);
    expect(selectedIds(s(), 'wall')).toEqual([c]);
    // A plain click starts over; another kind starts a new selection.
    s().toggleSelect('wall', a!);
    s().select({ kind: 'wall', id: b! });
    expect(s().group).toEqual([]);
    s().toggleSelect('item', 'i1');
    expect(s().selection).toEqual({ kind: 'item', id: 'i1' });
  });

  it('forgets walls that were deleted', () => {
    const store = createPlanStore(planFromLoop(rect(4, 3)));
    const [a, b] = Object.keys(store.getState().plan.walls);
    store.getState().toggleSelect('wall', a!);
    store.getState().toggleSelect('wall', b!);
    store.getState().apply((p) => deleteWall(p, b!));
    expect(selectedIds(store.getState(), 'wall')).toEqual([a]);
  });
});

describe('select tool with Shift', () => {
  const at = (x: number, y: number, free = false) => ({ point: { x, y }, radius: 0.15, free, button: 0 });

  beforeEach(() => {
    let plan = emptyPlan();
    plan = addItem(plan, createItem('table-square', { x: 1, y: 1 }, 't1'));
    plan = addItem(plan, createItem('table-square', { x: 3, y: 1 }, 't2'));
    usePlanStore.setState({ plan, selection: null, group: [] });
    useEditorStore.getState().resetTransient();
  });

  it('Shift-click collects objects, and dragging one moves them all', () => {
    const tool = createSelectTool();
    tool.onDown!(at(1, 1));
    tool.onUp!(at(1, 1));
    tool.onDown!(at(3, 1, true));
    tool.onUp!(at(3, 1, true));
    expect(selectedIds(usePlanStore.getState(), 'item')).toEqual(['t1', 't2']);
    tool.onDown!(at(3, 1));
    tool.onMove!(at(3, 2));
    tool.onUp!(at(3, 2));
    const { items } = usePlanStore.getState().plan;
    expect([items.t1!.y, items.t2!.y]).toEqual([2, 2]);
    expect(usePlanStore.getState().history.past).toHaveLength(1);
  });
});
