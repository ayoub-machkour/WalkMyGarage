import { updateSettings } from './settings';
import type { Plan, UpperFloors, UpperWindows, UpperWindowSize } from './types';

export const DEFAULT_WINDOWS: UpperWindows = {
  big: { width: 2.5, height: 1.55, sill: 0.95 },
  shutter: { width: 1.6, height: 1.1, sill: 1.15 },
  side: { width: 1.3, height: 1.1, sill: 1.25 },
  stair: { width: 1.2, height: 1.05, sill: 0 },
};

export const DEFAULT_UPPER: UpperFloors = { on: true, floors: 3, floorHeight: 3, protrusion: 0.15, overhang: 0.1, foot: false, color: '#d16755', topSpace: 1, windows: DEFAULT_WINDOWS };

export const LIMITS_UPPER = { floors: 8, floorHeight: [2.4, 5], protrusion: [0, 1.5], overhang: [0, 2], topSpace: [0, 4], width: [0.3, 4], height: [0.3, 3], sill: [0, 2.5] } as const;

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

export function clampWindow(w: UpperWindowSize): UpperWindowSize {
  return {
    width: clamp(w.width, ...LIMITS_UPPER.width),
    height: clamp(w.height, ...LIMITS_UPPER.height),
    sill: clamp(w.sill, ...LIMITS_UPPER.sill),
  };
}

/** Change the upper floors; the first change switches them on with the defaults of the real building. */
export function updateUpper(plan: Plan, patch: Partial<Omit<UpperFloors, 'windows'>> & { windows?: Partial<UpperWindows> }): Plan {
  const current = plan.settings.upper ?? { ...DEFAULT_UPPER, on: false };
  const { windows: windowPatch, ...rest } = patch;
  const next = { ...current, ...rest };
  const windows = { ...current.windows, ...windowPatch };
  return updateSettings(plan, {
    upper: {
      on: next.on,
      floors: Math.round(clamp(next.floors, 1, LIMITS_UPPER.floors)),
      floorHeight: clamp(next.floorHeight, ...LIMITS_UPPER.floorHeight),
      protrusion: clamp(next.protrusion, ...LIMITS_UPPER.protrusion),
      overhang: clamp(next.overhang, ...LIMITS_UPPER.overhang),
      foot: next.foot === true,
      topSpace: clamp(next.topSpace, ...LIMITS_UPPER.topSpace),
      color: /^#[0-9a-fA-F]{6}$/.test(next.color) ? next.color : current.color,
      windows: { big: clampWindow(windows.big), shutter: clampWindow(windows.shutter), side: clampWindow(windows.side), stair: clampWindow(windows.stair) },
    },
  });
}

/** Change one kind of window. */
export function updateUpperWindow(plan: Plan, kind: keyof UpperWindows, patch: Partial<UpperWindowSize>): Plan {
  const current = plan.settings.upper ?? { ...DEFAULT_UPPER, on: false };
  return updateUpper(plan, { windows: { [kind]: { ...current.windows[kind], ...patch } } });
}
