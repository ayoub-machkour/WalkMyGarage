import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { furnishDesign } from '../../scripts/furnish-plan';
import { parsePlan, serializePlan } from '../model/serialize';

// plan.json is the owner's own drawing and is not in the repository.
describe.skipIf(!existsSync('plan.json'))('furnishDesign on the owner plan', () => {
  const source = parsePlan(readFileSync('plan.json', 'utf8'));
  const plan = furnishDesign(source);
  const count = (type: string) => Object.values(plan.items).filter((i) => i.type === type).length;

  it('replaces the trial blocks with a kitchen line and a counter', () => {
    expect(count('cafe-counter')).toBe(1);
    expect(count('fridge')).toBe(1);
    expect(count('sink')).toBe(1);
    expect(Object.values(plan.items).filter((i) => i.type === 'block' && i.height < 0.1)).toHaveLength(0);
  });

  it('turns the shutters into glass shop fronts with a base under the side bays', () => {
    const bays = Object.values(plan.openings).filter((o) => o.kind === 'shutter');
    expect(bays.map((o) => o.infill).sort()).toEqual(['door', 'glass', 'glass']);
    expect(bays.every((o) => !o.closed)).toBe(true);
    expect(Object.values(plan.items).filter((i) => i.type === 'block' && i.height === 0.5)).toHaveLength(2);
  });

  it('adds a patio with four tables, a tree, TVs, AC units and cameras', () => {
    expect(count('table-round')).toBeGreaterThanOrEqual(4);
    expect(count('tree')).toBe(1);
    expect(count('tv')).toBeGreaterThanOrEqual(3);
    expect(count('ac-unit')).toBeGreaterThanOrEqual(3);
    expect(count('cctv')).toBeGreaterThanOrEqual(4);
  });

  it('leaves the source plan untouched and round-trips through the file format', () => {
    expect(Object.values(source.items).filter((i) => i.type === 'block')).toHaveLength(2);
    expect(parsePlan(serializePlan(plan)).items).toEqual(plan.items);
  });
});
