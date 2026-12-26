import { updateSettings } from './settings';
import type { BaseSlab, Plan } from './types';

export const DEFAULT_BASE: BaseSlab = { on: true, thickness: 0.3, left: 1, right: 1, top: 1, bottom: 1, color: '#b9b2a6' };

export const LIMITS_BASE = { margin: 50, thickness: 5 } as const;

/** Plan rectangle of the slab: the walls' outer extent grown by the margins; null when off or empty. */
export function baseRect(plan: Plan): { x0: number; y0: number; x1: number; y1: number } | null {
  const base = plan.settings.base;
  if (!base?.on) return null;
  const pts = Object.values(plan.nodes);
  if (!pts.length) return null;
  const xs = pts.map((p) => p.x);
  const ys = pts.map((p) => p.y);
  // The wall half-thickness counts too, so the slab never ends under the wall faces.
  const t = Math.max(0, ...Object.values(plan.walls).map((w) => w.thickness / 2));
  return {
    x0: Math.min(...xs) - t - base.left,
    y0: Math.min(...ys) - t - base.top,
    x1: Math.max(...xs) + t + base.right,
    y1: Math.max(...ys) + t + base.bottom,
  };
}

const clamp = (v: number, max: number) => Math.max(0, Math.min(max, v));

/** Change the slab; the first change switches it on with sensible defaults. */
export function updateBase(plan: Plan, patch: Partial<BaseSlab>): Plan {
  const current = plan.settings.base ?? { ...DEFAULT_BASE, on: false };
  const next = { ...current, ...patch };
  return updateSettings(plan, {
    base: {
      on: next.on,
      thickness: Math.max(0.02, clamp(next.thickness, LIMITS_BASE.thickness)),
      left: clamp(next.left, LIMITS_BASE.margin),
      right: clamp(next.right, LIMITS_BASE.margin),
      top: clamp(next.top, LIMITS_BASE.margin),
      bottom: clamp(next.bottom, LIMITS_BASE.margin),
      color: /^#[0-9a-fA-F]{6}$/.test(next.color) ? next.color : current.color,
    },
  });
}
