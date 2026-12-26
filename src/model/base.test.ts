import { describe, expect, it } from 'vitest';
import { baseRect, updateBase } from './base';
import { emptyPlan } from './defaults';
import { addWall } from './walls';
import { parsePlan, serializePlan } from './serialize';

describe('building base', () => {
  const walled = addWall(emptyPlan(), { x: 0, y: 0 }, { x: 10, y: 0 }).plan;

  it('is off until switched on, then wraps the walls by the margins', () => {
    expect(baseRect(walled)).toBeNull();
    const on = updateBase(walled, { on: true, left: 2, right: 3, top: 1, bottom: 4 });
    const r = baseRect(on)!;
    const t = walled.settings.defaultWallThickness / 2;
    expect(r.x0).toBeCloseTo(-2 - t);
    expect(r.x1).toBeCloseTo(13 + t);
    expect(r.y0).toBeCloseTo(-1 - t);
    expect(r.y1).toBeCloseTo(4 + t);
  });

  it('limits values and survives the file format', () => {
    const on = updateBase(walled, { on: true, thickness: 99, left: -3, color: 'nope' });
    expect(on.settings.base!.thickness).toBe(5);
    expect(on.settings.base!.left).toBe(0);
    expect(on.settings.base!.color).toBe('#b9b2a6');
    const back = parsePlan(serializePlan(on));
    expect(back.settings.base).toEqual(on.settings.base);
    expect(parsePlan(serializePlan(walled)).settings.base).toBeUndefined();
  });
});
