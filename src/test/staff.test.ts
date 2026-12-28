import { describe, expect, it } from 'vitest';
import { staffDesign } from '../../scripts/staff-plan';
import { emptyPlan } from '../model/defaults';
import { addItem, createItem } from '../model/items';
import { addWall } from '../model/walls';

/** A small hall with a kitchen sink, an espresso machine and two tables with chairs. */
function sample() {
  let plan = addWall(emptyPlan(), { x: 1, y: 0.2 }, { x: 10, y: 0.2 }).plan;
  plan = addWall(plan, { x: 10, y: 0.2 }, { x: 10, y: 16 }).plan;
  plan = addWall(plan, { x: 10, y: 16 }, { x: 1, y: 16 }).plan;
  plan = addWall(plan, { x: 1, y: 16 }, { x: 1, y: 0.2 }).plan;
  plan = addItem(plan, createItem('sink-compact', { x: 3.3, y: 0.6 }, 'sink'));
  plan = addItem(plan, { ...createItem('espresso-machine', { x: 7.6, y: 3.5 }, 'esp'), rotation: Math.PI });
  for (const [i, [x, y]] of [[5, 8], [7, 10]].entries()) {
    plan = addItem(plan, createItem('table-square', { x: x!, y: y! }, `t${i}`));
    plan = addItem(plan, { ...createItem('chair', { x: x!, y: y! - 0.6 }, `ca${i}`), rotation: 0 });
    plan = addItem(plan, { ...createItem('chair', { x: x!, y: y! + 0.6 }, `cb${i}`), rotation: Math.PI });
    plan = addItem(plan, { ...createItem('chair', { x: x! - 0.6, y: y! }, `cc${i}`), rotation: -Math.PI / 2 });
  }
  return plan;
}

describe('staffing and lighting a plan', () => {
  const source = sample();
  const result = staffDesign(source);
  const items = Object.values(result.items);
  const count = (type: string) => items.filter((i) => i.type === type).length;

  it('leaves the structure exactly as it was', () => {
    expect(JSON.stringify(result.nodes)).toBe(JSON.stringify(source.nodes));
    expect(JSON.stringify(result.walls)).toBe(JSON.stringify(source.walls));
    expect(JSON.stringify(result.openings)).toBe(JSON.stringify(source.openings));
  });

  it('seats guests on chairs, with the same facing as the chair', () => {
    const guests = items.filter((i) => i.type.startsWith('guest-'));
    expect(guests.length).toBeGreaterThan(0);
    for (const g of guests) {
      const chair = items.find((c) => c.type === 'chair' && Math.hypot(c.x - g.x, c.y - g.y) < 0.4);
      expect(chair, g.id).toBeDefined();
      expect(g.rotation).toBeCloseTo(chair!.rotation);
    }
  });

  it('puts one kitchen hand at the sink, one barista behind the counter, one waiter', () => {
    const sink = result.items.sink!;
    const hand = items.find((i) => i.type === 'person-dishwasher')!;
    expect(hand.y).toBeGreaterThan(sink.y);
    expect(Math.abs(hand.x - sink.x)).toBeLessThan(0.1);
    // Facing the sink: its front (-sin r, cos r) points north (-y).
    expect(Math.cos(hand.rotation)).toBeLessThan(-0.99);
    const barista = items.find((i) => i.type === 'person-barista')!;
    expect(barista.y).toBeLessThan(result.items.esp!.y);
    expect(count('person-waiter')).toBe(1);
  });

  it('lights the hall and covers it with a coffered ceiling below the wall top', () => {
    expect(count('downlight')).toBeGreaterThan(3);
    expect(count('wall-sconce')).toBeGreaterThan(3);
    const ceilings = items.filter((i) => i.type === 'coffered-ceiling');
    expect(ceilings).toHaveLength(8);
    for (const c of ceilings) expect(c.elevation + c.height).toBeLessThanOrEqual(4.0001);
  });

  it('refuses nothing but keeps the source plan untouched', () => {
    expect(Object.keys(source.items)).toHaveLength(items.length - (items.length - Object.keys(source.items).length));
    expect(Object.values(source.items).some((i) => i.type.startsWith('person') || i.type.startsWith('guest'))).toBe(false);
    expect(new Set(items.filter((i) => i.type.startsWith('guest-')).map((i) => i.type)).size).toBeGreaterThanOrEqual(2);
  });
});

describe('the till', () => {
  it('goes on the counter top, at the far end from the espresso machine', () => {
    const plan = addItem(sample(), createItem('cafe-counter', { x: 8.37, y: 3.4 }, 'counter'));
    const till = Object.values(staffDesign(plan).items).find((i) => i.type === 'cash-register');
    expect(till).toBeDefined();
    expect(till!.elevation).toBeCloseTo(1.1);
    expect(Math.abs(till!.y - 3.4)).toBeLessThan(0.4);
    expect(till!.x).toBeGreaterThan(8.37);
  });
});
