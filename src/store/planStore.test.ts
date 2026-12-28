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

describe('parsePlan hardening', () => {
  const minimal = { version: 1, nodes: {}, walls: {} };
  const underlay = { x: 0, y: 0, scale: 0.01, widthPx: 10, heightPx: 10, opacity: 0.5, visible: true };

  it('drops underlays that point at external URLs', () => {
    const remote = parsePlan(JSON.stringify({ ...minimal, underlay: { ...underlay, src: 'https://example.com/pixel.png' } }));
    expect(remote.underlay).toBeNull();
    const inline = parsePlan(JSON.stringify({ ...minimal, underlay: { ...underlay, src: 'data:image/png;base64,AAAA' } }));
    expect(inline.underlay?.src).toBe('data:image/png;base64,AAAA');
    const svg = parsePlan(JSON.stringify({ ...minimal, underlay: { ...underlay, src: 'data:image/svg+xml;base64,AAAA' } }));
    expect(svg.underlay).toBeNull();
  });

  it('replaces out-of-range or wrongly typed settings with defaults', () => {
    const plan = parsePlan(
      JSON.stringify({ ...minimal, settings: { gridSize: -1, showRoof: 'yes', cornice: { profile: 'baroque', color: 'red', height: 1e9 } } }),
    );
    expect(plan.settings.gridSize).toBe(0.01);
    expect(plan.settings.showRoof).toBe(false);
    expect(plan.settings.cornice.profile).toBe('ogee');
    expect(plan.settings.cornice.color).toBe('#efe6d6');
    expect(plan.settings.cornice.height).toBe(0.35);
  });

  it('moves plans saved with the old 10 cm grid to the 1 cm grid, and keeps other choices', () => {
    expect(parsePlan(JSON.stringify({ ...minimal, settings: { gridSize: 0.1 } })).settings.gridSize).toBe(0.01);
    expect(parsePlan(JSON.stringify({ ...minimal, settings: { gridSize: 0.25 } })).settings.gridSize).toBe(0.25);
  });

  it('rejects openings with unknown kinds or non-numeric sizes', () => {
    const base = {
      version: 1,
      nodes: { a: { id: 'a', x: 0, y: 0 }, b: { id: 'b', x: 3, y: 0 } },
      walls: { w: { id: 'w', a: 'a', b: 'b', thickness: 0.2, height: 3 } },
    };
    const opening = { id: 'o', wallId: 'w', kind: 'door', offset: 1, width: 0.9, height: 2, sill: 0 };
    expect(() => parsePlan(JSON.stringify({ ...base, openings: { o: { ...opening, kind: 'portal' } } }))).toThrow('unknown kind');
    expect(() => parsePlan(JSON.stringify({ ...base, openings: { o: { ...opening, width: '1' } } }))).toThrow('bad dimensions');
  });

  it('keeps only string room names', () => {
    const plan = parsePlan(JSON.stringify({ ...minimal, roomNames: { a: 'Salon', b: { evil: true } } }));
    expect(plan.roomNames).toEqual({ a: 'Salon' });
  });
});

describe('resource limits', () => {
  const base = {
    version: 1,
    nodes: { a: { id: 'a', x: 0, y: 0 }, b: { id: 'b', x: 3, y: 0 } },
    walls: { w: { id: 'w', a: 'a', b: 'b', thickness: 0.2, height: 3 } },
  };

  it('rejects absurdly large items and openings in files', () => {
    const item = { id: 'i', type: 'stairs', x: 0, y: 0, rotation: 0, width: 1, depth: 2, height: 1e9, elevation: 0 };
    expect(() => parsePlan(JSON.stringify({ ...base, items: { i: item } }))).toThrow('bad dimensions');
    const opening = { id: 'o', wallId: 'w', kind: 'shutter', offset: 1, width: 1, height: 1e9, sill: 0 };
    expect(() => parsePlan(JSON.stringify({ ...base, openings: { o: opening } }))).toThrow('bad dimensions');
  });

  it('clamps typed values and repeated geometry counts', async () => {
    const { addItem, createItem, updateItem } = await import('../model/items');
    const { repeatCount, LIMITS } = await import('../model/limits');
    let plan = addItem(emptyPlan(), createItem('stairs', { x: 0, y: 0 }, 's'));
    plan = updateItem(plan, 's', { height: 1e9 });
    expect(plan.items.s!.height).toBe(LIMITS.itemSize);
    expect(repeatCount(1e12)).toBe(LIMITS.repeats);
  });
});
