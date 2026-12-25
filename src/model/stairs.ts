import { clamp } from './limits';
import { updateItem } from './items';
import type { Id, Item, Plan } from './types';

/** Most steps one staircase can have. */
export const MAX_STEPS = 60;
export const MIN_STEPS = 2;
/** Comfortable step height (riser) used when stairs have no step count of their own. */
export const DEFAULT_RISER = 0.175;

/** How many steps the stairs have: their own count, or one about every 17.5 cm of height. */
export function stepCount(item: Pick<Item, 'steps' | 'height'>): number {
  return item.steps ?? clamp(Math.round(item.height / DEFAULT_RISER), 3, MAX_STEPS);
}

/** Height of one step (the riser) and its depth (the tread), in metres. */
export function stepSize(item: Pick<Item, 'steps' | 'height' | 'depth'>): { riser: number; tread: number } {
  const n = stepCount(item);
  return { riser: item.height / n, tread: item.depth / n };
}

/**
 * Give the stairs `count` steps. Each step keeps its size, so the staircase grows or shrinks by
 * whole steps: one more step is one more riser of height and one more tread of length.
 */
export function setStepCount(plan: Plan, id: Id, count: number): Plan {
  const item = plan.items[id];
  if (!item) return plan;
  const n = clamp(Math.round(count), MIN_STEPS, MAX_STEPS);
  const { riser, tread } = stepSize(item);
  return updateItem(plan, id, { steps: n, height: riser * n, depth: tread * n });
}

/** Set the height of every step; the staircase's total height follows. */
export function setRiser(plan: Plan, id: Id, riser: number): Plan {
  const item = plan.items[id];
  if (!item || !(riser > 0)) return plan;
  const n = stepCount(item);
  return updateItem(plan, id, { steps: n, height: riser * n });
}

/** Set the depth of every step; the staircase's total length follows. */
export function setTread(plan: Plan, id: Id, tread: number): Plan {
  const item = plan.items[id];
  if (!item || !(tread > 0)) return plan;
  const n = stepCount(item);
  return updateItem(plan, id, { steps: n, depth: tread * n });
}
