import { updateSettings } from './settings';
import type { Plan, UpperFloors } from './types';

export const DEFAULT_UPPER: UpperFloors = { on: true, floors: 3, floorHeight: 3, protrusion: 0.15, color: '#d16755' };

export const LIMITS_UPPER = { floors: 8, floorHeight: [2.4, 5], protrusion: [0, 0.6] } as const;

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** Change the upper floors; the first change switches them on with the defaults of the real building. */
export function updateUpper(plan: Plan, patch: Partial<UpperFloors>): Plan {
  const current = plan.settings.upper ?? { ...DEFAULT_UPPER, on: false };
  const next = { ...current, ...patch };
  return updateSettings(plan, {
    upper: {
      on: next.on,
      floors: Math.round(clamp(next.floors, 1, LIMITS_UPPER.floors)),
      floorHeight: clamp(next.floorHeight, ...LIMITS_UPPER.floorHeight),
      protrusion: clamp(next.protrusion, ...LIMITS_UPPER.protrusion),
      color: /^#[0-9a-fA-F]{6}$/.test(next.color) ? next.color : current.color,
    },
  });
}
