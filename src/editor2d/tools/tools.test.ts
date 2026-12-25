import { emptyPlan } from '../../model/defaults';
import { wallLength } from '../../model/queries';
import { usePlanStore } from '../../store/planStore';
import { useEditorStore } from '../editorStore';
import { createOpeningTool } from './openingTool';
import { createRectTool } from './rectTool';
import { createWallTool } from './wallTool';

const input = (x: number, y: number) => ({ point: { x, y }, radius: 0.15, free: false, button: 0 });
const key = (k: string) => new KeyboardEvent('keydown', { key: k });

beforeEach(() => {
  usePlanStore.setState({ plan: emptyPlan(), selection: null });
  useEditorStore.getState().resetTransient();
});

describe('wall tool', () => {
  it('draws chained walls with clicks', () => {
    const tool = createWallTool();
    tool.onDown!(input(0, 0));
    tool.onDown!(input(3, 0));
    tool.onDown!(input(3, 2));
    expect(Object.keys(usePlanStore.getState().plan.walls)).toHaveLength(2);
  });

  it('places exact lengths typed on the keyboard', () => {
    const tool = createWallTool();
    tool.onDown!(input(0, 0));
    tool.onMove!(input(2, 0.01));
    for (const k of ['4', ',', '2', '5']) expect(tool.onKey!(key(k))).toBe(true);
    tool.onKey!(key('Enter'));
    const { plan } = usePlanStore.getState();
    const wall = Object.values(plan.walls)[0]!;
    expect(wallLength(plan, wall)).toBeCloseTo(4.25);
    expect(useEditorStore.getState().chainStart!.x).toBeCloseTo(4.25);
  });

  it('accepts polar input', () => {
    const tool = createWallTool();
    tool.onDown!(input(0, 0));
    for (const k of '2<90') tool.onKey!(key(k));
    tool.onKey!(key('Enter'));
    const end = useEditorStore.getState().chainStart!;
    expect(end.x).toBeCloseTo(0);
    expect(end.y).toBeCloseTo(-2);
  });

  it('stops the chain when closing onto an existing corner', () => {
    const tool = createWallTool();
    for (const [x, y] of [[0, 0], [3, 0], [3, 3], [0, 3], [0, 0]] as const) tool.onDown!(input(x, y));
    expect(Object.keys(usePlanStore.getState().plan.walls)).toHaveLength(4);
    expect(useEditorStore.getState().chainStart).toBeNull();
  });
});

describe('opening tool', () => {
  it('places a door on the wall under the cursor and selects it', () => {
    const wallTool = createWallTool();
    wallTool.onDown!(input(0, 0));
    wallTool.onDown!(input(4, 0));
    const door = createOpeningTool('door');
    door.onMove!(input(2, 0.05));
    door.onDown!(input(2, 0.05));
    const { plan, selection } = usePlanStore.getState();
    expect(Object.values(plan.openings)).toHaveLength(1);
    expect(selection?.kind).toBe('opening');
  });
});

describe('block tool', () => {
  const items = () => Object.values(usePlanStore.getState().plan.items);

  it('turns a drawn rectangle into a selected solid block, ready to extrude', () => {
    const tool = createRectTool('block');
    tool.onDown!(input(1, 1));
    tool.onDown!(input(4, 1.8));
    const [block] = items();
    expect(block).toMatchObject({ type: 'block', x: 2.5, y: 1.4 });
    expect(block!.width).toBeCloseTo(3);
    expect(block!.depth).toBeCloseTo(0.8);
    expect(Object.keys(usePlanStore.getState().plan.walls)).toHaveLength(0);
    expect(usePlanStore.getState().selection).toEqual({ kind: 'item', id: block!.id });
    expect(useEditorStore.getState().extrudeItem).toBe(block!.id);
  });

  it('takes a typed size and ignores a zero-size click', () => {
    const tool = createRectTool('block');
    tool.onDown!(input(0, 0));
    tool.onDown!(input(0, 0));
    expect(items()).toHaveLength(0);
    tool.onDown!(input(0, 0));
    tool.onMove!(input(1, 1));
    for (const k of '3x0.8') tool.onKey!(key(k));
    tool.onKey!(key('Enter'));
    expect(items()[0]).toMatchObject({ width: 3, depth: 0.8, x: 1.5, y: 0.4 });
  });
});
