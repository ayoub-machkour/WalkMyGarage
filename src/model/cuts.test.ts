import { describe, expect, it } from 'vitest';
import { blockUnder, canOfferCut, holesIn, setCut } from './cuts';
import { emptyPlan } from './defaults';
import { addItem, createItem } from './items';
import { parsePlan, serializePlan } from './serialize';

const block = { ...createItem('block', { x: 5, y: 5 }, 'b'), width: 2, depth: 1, height: 0.9 };
const sink = { ...createItem('sink-compact', { x: 5.5, y: 5 }, 's'), width: 0.8, depth: 0.4 };
const plan = addItem(addItem(emptyPlan(), block), sink);

describe('sink cut', () => {
  it('finds the block under a sink and offers the cut once', () => {
    expect(blockUnder(plan, 's')?.id).toBe('b');
    expect(canOfferCut(plan, 's')).toBe(true);
    expect(canOfferCut(setCut(plan, 's', true), 's')).toBe(false);
  });

  it('does not offer a cut outside any block or for other objects', () => {
    const away = addItem(plan, { ...sink, id: 'far', x: 9, y: 9 });
    expect(canOfferCut(away, 'far')).toBe(false);
    expect(canOfferCut(addItem(plan, { ...createItem('table', { x: 5, y: 5 }, 't') }), 't')).toBe(false);
  });

  it('turns the sink footprint into a hole in the block axes', () => {
    const cut = setCut(plan, 's', true);
    const [hole] = holesIn(cut.items.b!, Object.values(cut.items));
    const xs = hole!.map((p) => p.x);
    const ys = hole!.map((p) => p.y);
    expect([Math.min(...xs), Math.max(...xs)].map((v) => +v.toFixed(2))).toEqual([0.1, 0.9]);
    expect([Math.min(...ys), Math.max(...ys)].map((v) => +v.toFixed(2))).toEqual([-0.2, 0.2]);
  });

  it('follows the block when it is turned', () => {
    const turned = addItem(addItem(emptyPlan(), { ...block, rotation: Math.PI / 2 }), { ...sink, x: 5, y: 5.5, rotation: Math.PI / 2 });
    const cut = setCut(turned, 's', true);
    const [hole] = holesIn(cut.items.b!, Object.values(cut.items));
    const xs = hole!.map((p) => p.x);
    expect([Math.min(...xs), Math.max(...xs)].map((v) => +v.toFixed(2))).toEqual([0.1, 0.9]);
  });

  it('keeps the hole inside the block when the sink sticks out', () => {
    const edge = addItem(addItem(emptyPlan(), block), { ...sink, x: 5.9 });
    const [hole] = holesIn(setCut(edge, 's', true).items.b!, Object.values(setCut(edge, 's', true).items));
    expect(Math.max(...hole!.map((p) => p.x))).toBeLessThanOrEqual(0.99);
  });

  it('can be removed and survives the file format', () => {
    const cut = setCut(plan, 's', true);
    expect(parsePlan(serializePlan(cut)).items.s!.cutInto).toBe('b');
    expect(setCut(cut, 's', false).items.s!.cutInto).toBeUndefined();
    expect(holesIn(cut.items.b!, Object.values(setCut(cut, 's', false).items))).toEqual([]);
  });
});
