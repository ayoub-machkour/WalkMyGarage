import { describe, expect, it } from 'vitest';
import { addLounge, rebuildStairs, turnCameras } from '../../scripts/restyle-plan';
import { emptyPlan } from '../model/defaults';
import { addItem, createItem } from '../model/items';
import { supportHeight } from '../model/platform';

describe('restyle helpers', () => {
  it('builds a flight, a landing and a second flight that meet at the same height', () => {
    const plan = rebuildStairs(addItem(emptyPlan(), createItem('stairs', { x: 1, y: 1 })));
    const items = Object.values(plan.items);
    const flights = items.filter((i) => i.type === 'stairs').sort((a, b) => a.elevation - b.elevation);
    const landing = items.find((i) => i.type === 'block')!;
    expect(flights).toHaveLength(2);
    expect(flights[0]!.elevation + flights[0]!.height).toBeCloseTo(landing.height);
    expect(flights[1]!.elevation).toBeCloseTo(landing.height);
    expect(flights[1]!.elevation + flights[1]!.height).toBeCloseTo(3);
  });

  it('puts the lounge seating on a base', () => {
    const plan = addLounge(emptyPlan());
    const items = Object.values(plan.items);
    const sofa = items.find((i) => i.type === 'sofa')!;
    expect(supportHeight(sofa, items)).toBeCloseTo(0.15);
    expect(items.filter((i) => i.type === 'armchair')).toHaveLength(2);
    expect(items.some((i) => i.type === 'chair')).toBe(false);
  });

  it('turns every camera half a turn', () => {
    const plan = turnCameras(addItem(emptyPlan(), createItem('cctv', { x: 0, y: 0 }, 'c')));
    expect(plan.items.c!.rotation).toBeCloseTo(Math.PI);
  });
});
