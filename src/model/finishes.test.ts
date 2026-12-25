import { describe, expect, it } from 'vitest';
import { emptyPlan } from './defaults';
import { floorOf, isFloorFinish, setRoomFloor } from './finishes';
import { parsePlan, serializePlan } from './serialize';

describe('floor finishes', () => {
  it('recognises only known finishes', () => {
    expect(isFloorFinish('zellige')).toBe(true);
    expect(isFloorFinish('marble')).toBe(true);
    expect(isFloorFinish('lava')).toBe(false);
    expect(isFloorFinish(3)).toBe(false);
  });

  it('falls back to the plan default until a room gets its own finish', () => {
    const plan = emptyPlan();
    expect(floorOf(plan, 'room-a')).toBe(plan.settings.defaultFloor);
    const next = setRoomFloor(plan, 'room-a', 'terracotta');
    expect(floorOf(next, 'room-a')).toBe('terracotta');
    expect(floorOf(next, 'room-b')).toBe(plan.settings.defaultFloor);
    expect(plan.roomFloors).toEqual({});
  });

  it('survives a save and load, dropping unknown values', () => {
    const plan = setRoomFloor(emptyPlan(), 'room-a', 'stone');
    const raw = JSON.parse(serializePlan(plan));
    raw.plan.roomFloors['room-b'] = 'lava';
    raw.plan.settings.defaultFloor = 'lava';
    raw.plan.settings.wallSurface = { material: 'paint', color: 'url(evil)' };
    const loaded = parsePlan(JSON.stringify(raw));
    expect(loaded.roomFloors).toEqual({ 'room-a': 'stone' });
    expect(loaded.settings.defaultFloor).toBe(emptyPlan().settings.defaultFloor);
    expect(loaded.settings.wallSurface).toEqual({ material: 'paint', color: null });
  });
});
