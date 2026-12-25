import type { Plan, Vec2 } from './types';
import { addWall, type WallOptions } from './walls';

/** Four walls forming an axis-aligned room between two opposite corners. */
export function addRectangle(plan: Plan, p1: Vec2, p2: Vec2, options: WallOptions = {}): Plan {
  if (Math.abs(p2.x - p1.x) < 0.1 || Math.abs(p2.y - p1.y) < 0.1) return plan;
  const corners: Vec2[] = [p1, { x: p2.x, y: p1.y }, p2, { x: p1.x, y: p2.y }];
  let next = plan;
  for (let i = 0; i < 4; i++) next = addWall(next, corners[i]!, corners[(i + 1) % 4]!, options).plan;
  return next;
}
