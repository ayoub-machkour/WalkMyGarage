import { findNodeNear, findWallNear } from '../model/queries';
import type { Id, Plan, Vec2 } from '../model/types';
import { add, distance, scale, sub } from './vec';

export type SnapKind = 'node' | 'wall' | 'angle' | 'grid' | 'none';

export interface SnapResult {
  readonly point: Vec2;
  readonly kind: SnapKind;
  readonly nodeId?: Id;
  readonly wallId?: Id;
}

export interface SnapOptions {
  readonly grid: number;
  /** Capture radius in metres (screen pixels / zoom). */
  readonly radius: number;
  /** Previous point when drawing: enables 15° angle locking. */
  readonly from?: Vec2;
  readonly ignoreNodes?: ReadonlySet<Id>;
  readonly ignoreWalls?: ReadonlySet<Id>;
  readonly enabled?: boolean;
}

export const ANGLE_STEP = Math.PI / 12;

export const roundTo = (value: number, step: number) => (step > 0 ? Math.round(value / step) * step : value);

export function snapToGrid(p: Vec2, grid: number): Vec2 {
  return { x: roundTo(p.x, grid), y: roundTo(p.y, grid) };
}

/** Lock the direction from `from` to `p` to the nearest angle step, length rounded to the grid. */
export function snapAngle(from: Vec2, p: Vec2, grid: number): Vec2 {
  const d = sub(p, from);
  const len = roundTo(Math.hypot(d.x, d.y), grid);
  const angle = Math.round(Math.atan2(d.y, d.x) / ANGLE_STEP) * ANGLE_STEP;
  return add(from, scale({ x: Math.cos(angle), y: Math.sin(angle) }, len));
}

/** Snap priority: existing corner, then wall, then angle lock, then grid. */
export function snapPoint(plan: Plan, p: Vec2, opts: SnapOptions): SnapResult {
  if (opts.enabled === false) return { point: p, kind: 'none' };
  const nodes = opts.ignoreNodes
    ? { ...plan, nodes: Object.fromEntries(Object.entries(plan.nodes).filter(([id]) => !opts.ignoreNodes!.has(id))) }
    : plan;
  const node = findNodeNear(nodes, p, opts.radius);
  if (node) return { point: { x: node.x, y: node.y }, kind: 'node', nodeId: node.id };
  const wall = findWallNear(plan, p, opts.radius * 0.6, opts.ignoreWalls);
  if (wall && wall.distance <= opts.radius * 0.6) {
    return { point: wall.point, kind: 'wall', wallId: wall.wall.id };
  }
  if (opts.from && distance(opts.from, p) > opts.grid) {
    return { point: snapAngle(opts.from, p, opts.grid), kind: 'angle' };
  }
  return { point: snapToGrid(p, opts.grid), kind: 'grid' };
}
