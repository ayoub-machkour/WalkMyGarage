import { emptyPlan } from '../model/defaults';
import type { Plan, Vec2 } from '../model/types';
import { addWall } from '../model/walls';

/** Closed polyline of walls through the given points. */
export function planFromLoop(points: Vec2[], base: Plan = emptyPlan()): Plan {
  let plan = base;
  for (let i = 0; i < points.length; i++) {
    plan = addWall(plan, points[i]!, points[(i + 1) % points.length]!).plan;
  }
  return plan;
}

export const rect = (w: number, h: number, x = 0, y = 0): Vec2[] => [
  { x, y },
  { x: x + w, y },
  { x: x + w, y: y + h },
  { x, y: y + h },
];

export const near = (a: number, b: number, eps = 1e-6) => Math.abs(a - b) < eps;
