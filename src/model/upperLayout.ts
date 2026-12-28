import { frontEntrance } from '../geometry/walk';
import { openingFrame } from '../geometry/wallPieces';
import { dot, sub } from '../geometry/vec';
import { wallTop } from './walls';
import type { Plan, Vec2 } from './types';

/** Where the upper floors stand: a local frame at the middle of the front face, on top of the walls. */
export interface UpperLayout {
  /** Plan position of the middle of the front face. */
  readonly origin: Vec2;
  /** Turn about the vertical axis that brings local +z (out of the front) to the street. */
  readonly rotY: number;
  readonly width: number;
  readonly depth: number;
  /** Height of the top of the ground-floor walls. */
  readonly baseY: number;
}

/** The street side: the wall carrying the garage doors, snapped to the nearest plan axis (south without one). */
function streetNormal(plan: Plan, middle: Vec2): Vec2 {
  const entrance = frontEntrance(plan);
  if (!entrance) return { x: 0, y: 1 };
  const { center, normal } = openingFrame(plan, entrance);
  const outward = dot(normal, sub(center, middle)) >= 0 ? normal : { x: -normal.x, y: -normal.y };
  return Math.abs(outward.x) > Math.abs(outward.y) ? { x: Math.sign(outward.x), y: 0 } : { x: 0, y: Math.sign(outward.y) || 1 };
}

export function upperLayout(plan: Plan): UpperLayout | null {
  if (!plan.settings.upper?.on) return null;
  const nodes = Object.values(plan.nodes);
  if (!nodes.length) return null;
  const t = Math.max(0, ...Object.values(plan.walls).map((w) => w.thickness / 2));
  const x0 = Math.min(...nodes.map((n) => n.x)) - t;
  const x1 = Math.max(...nodes.map((n) => n.x)) + t;
  const y0 = Math.min(...nodes.map((n) => n.y)) - t;
  const y1 = Math.max(...nodes.map((n) => n.y)) + t;
  const middle = { x: (x0 + x1) / 2, y: (y0 + y1) / 2 };
  const n = streetNormal(plan, middle);
  const alongX = n.x === 0;
  return {
    origin: alongX ? { x: middle.x, y: n.y > 0 ? y1 : y0 } : { x: n.x > 0 ? x1 : x0, y: middle.y },
    rotY: Math.atan2(n.x, n.y),
    width: alongX ? x1 - x0 : y1 - y0,
    depth: alongX ? y1 - y0 : x1 - x0,
    baseY: Math.max(0, ...Object.values(plan.walls).map(wallTop)),
  };
}
