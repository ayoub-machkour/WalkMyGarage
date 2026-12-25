import { distance } from '../geometry/vec';
import type { Plan, Underlay, Vec2 } from './types';

/** Default import scale: 1000 px = 10 m, refined later by calibration. */
export const DEFAULT_UNDERLAY_SCALE = 0.01;

export function setUnderlay(plan: Plan, underlay: Underlay | null): Plan {
  return { ...plan, underlay };
}

export function updateUnderlay(plan: Plan, patch: Partial<Underlay>): Plan {
  return plan.underlay ? { ...plan, underlay: { ...plan.underlay, ...patch } } : plan;
}

/**
 * Rescale the underlay so the picked segment p1→p2 measures `real` metres,
 * keeping p1 fixed on screen so the image doesn't jump away from the cursor.
 */
export function calibrateUnderlay(plan: Plan, p1: Vec2, p2: Vec2, real: number): Plan {
  const u = plan.underlay;
  const measured = distance(p1, p2);
  if (!u || measured < 1e-6 || !(real > 0)) return plan;
  const k = real / measured;
  return {
    ...plan,
    underlay: { ...u, scale: u.scale * k, x: p1.x + (u.x - p1.x) * k, y: p1.y + (u.y - p1.y) * k },
  };
}
