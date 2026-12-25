import { parsePlan, serializePlan } from '../model/serialize';
import type { Plan } from '../model/types';

export const STORAGE_KEY = 'walkmygarage.plan.v1';

export function loadSavedPlan(storage: Storage | undefined = globalThis.localStorage): Plan | null {
  try {
    const text = storage?.getItem(STORAGE_KEY);
    return text ? parsePlan(text) : null;
  } catch {
    return null;
  }
}

export function savePlan(plan: Plan, storage: Storage | undefined = globalThis.localStorage): boolean {
  try {
    storage?.setItem(STORAGE_KEY, serializePlan(plan));
    return true;
  } catch {
    // Quota exceeded (usually a huge underlay image): keep working without auto-save.
    return false;
  }
}

export interface Debounced<A extends unknown[]> {
  (...args: A): void;
  cancel: () => void;
}

/** Trailing-edge debounce for auto-save. */
export function debounce<A extends unknown[]>(fn: (...args: A) => void, ms: number): Debounced<A> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const run = (...args: A) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), ms);
  };
  return Object.assign(run, { cancel: () => clearTimeout(timer) });
}
