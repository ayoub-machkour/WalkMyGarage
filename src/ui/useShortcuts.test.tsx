import { fireEvent, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { emptyPlan } from '../model/defaults';
import { addOpening } from '../model/openings';
import { createItem, addItem } from '../model/items';
import { addWall } from '../model/walls';
import { usePlanStore } from '../store/planStore';
import { useShortcuts } from './useShortcuts';

const press = (key: string, init: KeyboardEventInit = {}) => fireEvent.keyDown(window, { key, ...init });

function setup() {
  const walled = addWall(emptyPlan(), { x: 0, y: 0 }, { x: 4, y: 0 });
  const wallId = walled.wallIds[0]!;
  let plan = addOpening(walled.plan, wallId, 'shutter', 2, 'door-1');
  plan = addItem(plan, createItem('column', { x: 1, y: 1 }, 'col-1'));
  usePlanStore.getState().load(plan);
  return { wallId };
}

describe('arrow keys', () => {
  beforeEach(() => {
    renderHook(() => useShortcuts());
  });

  it('move an object 1 cm, or 10 cm with Shift', () => {
    setup();
    usePlanStore.getState().select({ kind: 'item', id: 'col-1' });
    press('ArrowRight');
    expect(usePlanStore.getState().plan.items['col-1']!.x).toBeCloseTo(1.01, 6);
    press('ArrowDown', { shiftKey: true });
    expect(usePlanStore.getState().plan.items['col-1']!.y).toBeCloseTo(1.1, 6);
  });

  it('slide a selected wall', () => {
    const { wallId } = setup();
    usePlanStore.getState().select({ kind: 'wall', id: wallId });
    press('ArrowDown');
    const { plan } = usePlanStore.getState();
    expect(plan.nodes[plan.walls[wallId]!.a]!.y).toBeCloseTo(0.01, 6);
    expect(plan.nodes[plan.walls[wallId]!.b]!.y).toBeCloseTo(0.01, 6);
  });

  it('slide a selected door or garage door along its wall', () => {
    setup();
    usePlanStore.getState().select({ kind: 'opening', id: 'door-1' });
    press('ArrowRight');
    press('ArrowRight', { shiftKey: true });
    expect(usePlanStore.getState().plan.openings['door-1']!.offset).toBeCloseTo(2.11, 6);
    press('ArrowLeft');
    expect(usePlanStore.getState().plan.openings['door-1']!.offset).toBeCloseTo(2.1, 6);
  });
});
