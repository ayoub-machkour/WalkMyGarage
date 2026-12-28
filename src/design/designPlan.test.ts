import { describe, expect, it } from 'vitest';
import { planFromLoop, rect } from '../test/fixtures';
import { addItem, createItem } from '../model/items';
import { addOpening } from '../model/openings';
import { setWallSurface } from '../model/surfaces';
import type { Plan } from '../model/types';
import { designPlan, PALETTE } from './designPlan';

function cafe(): Plan {
  let plan = planFromLoop(rect(8, 6));
  const at = (type: string, x: number, y: number, extra = {}) => addItem(plan, { ...createItem(type, { x, y }), ...extra });
  plan = at('table-round', 3, 3);
  plan = at('chair', 3, 3.7);
  plan = at('bistro-chair', 4, 3.7);
  plan = at('armchair', 5, 3.7);
  plan = at('espresso-machine', 6, 1, { rotation: Math.PI, elevation: 1.1, width: 0.8 });
  plan = at('pos', 7.8, 1, { elevation: 1.1 });
  plan = at('modern-sofa', 1.4, 3, { rotation: (3 * Math.PI) / 2, width: 2.68, depth: 0.78 });
  plan = addOpening(plan, Object.keys(plan.walls)[0]!, 'door', 2);
  return plan;
}

describe('designPlan', () => {
  const before = cafe();
  const after = designPlan(before);
  const items = (p: Plan) => Object.values(p.items);

  it('never moves a table, chair, armchair or any other existing item, except the sofa it turns into a U', () => {
    for (const item of items(before).filter((i) => i.type !== 'modern-sofa')) {
      const now = after.items[item.id]!;
      expect([now.x, now.y, now.rotation, now.width, now.depth]).toEqual([item.x, item.y, item.rotation, item.width, item.depth]);
    }
  });

  it('keeps nodes, walls and openings and only repaints walls', () => {
    expect(after.nodes).toEqual(before.nodes);
    expect(after.openings).toEqual(before.openings);
    for (const w of Object.values(before.walls)) expect([after.walls[w.id]!.a, after.walls[w.id]!.b, after.walls[w.id]!.thickness]).toEqual([w.a, w.b, w.thickness]);
  });

  it('paints tables, chairs and armchairs from the palette', () => {
    const of = (type: string) => items(after).find((i) => i.type === type)!;
    expect(of('table-round').surface).toEqual(PALETTE.table);
    expect(of('chair').surface).toEqual(PALETTE.chair);
    expect(of('bistro-chair').surface).toEqual(PALETTE.bistroChair);
    expect(of('armchair').surface).toEqual(PALETTE.armchair);
  });

  it('shows the café finish on the inside of the outer walls and keeps the outside', () => {
    for (const w of Object.values(after.walls)) {
      expect(w.inner).toEqual(PALETTE.wall);
      expect(w.surface).toEqual(before.walls[w.id]!.surface);
    }
  });

  it('leaves a glass wall and its openings alone', () => {
    let plan = cafe();
    const id = Object.keys(plan.walls)[1]!;
    plan = setWallSurface(plan, id, { material: 'glass', color: null });
    expect(designPlan(plan).walls[id]!.surface?.material).toBe('glass');
  });

  it('turns the sofa into one U against the same wall, facing the same way', () => {
    const old = items(before).find((i) => i.type === 'modern-sofa')!;
    const u = after.items[old.id]!;
    expect(u.type).toBe('sofa-u');
    expect(u.rotation).toBe(old.rotation);
    // The back edge stays where it was: the centre moved by half of the extra depth, towards the front.
    const front = { x: -Math.sin(old.rotation), y: Math.cos(old.rotation) };
    const back = (i: typeof old) => [i.x - front.x * (i.depth / 2), i.y - front.y * (i.depth / 2)];
    expect(back(u)[0]).toBeCloseTo(back(old)[0]!, 6);
    expect(back(u)[1]).toBeCloseTo(back(old)[1]!, 6);
  });

  it('puts the grinder, blender and teapot on the counter between the espresso machine and the till', () => {
    const added = ['coffee-grinder', 'blender', 'teapot'].map((t) => items(after).find((i) => i.type === t));
    expect(added.every(Boolean)).toBe(true);
    const espresso = items(after).find((i) => i.type === 'espresso-machine')!;
    const till = items(after).find((i) => i.type === 'pos')!;
    for (const m of added) {
      expect(m!.elevation).toBe(1.1);
      expect(m!.x).toBeGreaterThan(espresso.x + espresso.width / 2);
      expect(m!.x + m!.width / 2).toBeLessThan(till.x - till.width / 2);
    }
  });
});
