import { emptyPlan } from '../model/defaults';
import { samplePlan } from '../model/samples';
import { parsePlan, serializePlan } from '../model/serialize';
import { addWall, deleteWall, moveNode } from '../model/walls';
import { createPlanStore } from './planStore';
import { loadSavedPlan, savePlan } from './persistence';

const addSegment = (x: number) => (p: ReturnType<typeof emptyPlan>) => addWall(p, { x, y: 0 }, { x: x + 1, y: 0 }).plan;

describe('plan store', () => {
  it('undoes and redoes edits', () => {
    const store = createPlanStore(emptyPlan());
    store.getState().apply(addSegment(0));
    store.getState().apply(addSegment(5));
    expect(Object.keys(store.getState().plan.walls)).toHaveLength(2);
    store.getState().undo();
    expect(Object.keys(store.getState().plan.walls)).toHaveLength(1);
    store.getState().redo();
    expect(Object.keys(store.getState().plan.walls)).toHaveLength(2);
  });

  it('records a whole drag as one undo step', () => {
    const store = createPlanStore(addSegment(0)(emptyPlan()));
    const nodeId = Object.keys(store.getState().plan.nodes)[0]!;
    store.getState().begin();
    for (let i = 1; i <= 5; i++) store.getState().preview((p) => moveNode(p, nodeId, { x: -i, y: 0 }));
    store.getState().commit();
    expect(store.getState().history.past).toHaveLength(1);
    store.getState().undo();
    expect(store.getState().plan.nodes[nodeId]!.x).toBe(0);
  });

  it('ignores no-op edits and clears stale selection', () => {
    const store = createPlanStore(addSegment(0)(emptyPlan()));
    store.getState().apply((p) => p);
    expect(store.getState().history.past).toHaveLength(0);
    const wallId = Object.keys(store.getState().plan.walls)[0]!;
    store.getState().select({ kind: 'wall', id: wallId });
    store.getState().apply((p) => deleteWall(p, wallId));
    expect(store.getState().selection).toBeNull();
  });
});

describe('serialization', () => {
  it('round-trips the sample plan', () => {
    const plan = samplePlan();
    expect(parsePlan(serializePlan(plan))).toEqual(plan);
  });

  it('rejects broken files with a clear message', () => {
    expect(() => parsePlan('nope')).toThrow('not valid JSON');
    expect(() => parsePlan('{"version":2}')).toThrow('unsupported version');
    const bad = { version: 1, nodes: {}, walls: { w: { id: 'w', a: 'x', b: 'y', thickness: 0.2, height: 3 } } };
    expect(() => parsePlan(JSON.stringify(bad))).toThrow('missing corner');
  });

  it('fills settings missing from older files', () => {
    const plan = parsePlan(JSON.stringify({ version: 1, nodes: {}, walls: {} }));
    expect(plan.settings.cornice.profile).toBe('ogee');
    expect(plan.openings).toEqual({});
  });

  it('saves to and loads from storage', () => {
    const plan = samplePlan();
    expect(savePlan(plan, localStorage)).toBe(true);
    expect(loadSavedPlan(localStorage)).toEqual(plan);
  });
});
