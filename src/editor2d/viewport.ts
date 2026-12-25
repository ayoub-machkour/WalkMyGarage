import type { Vec2 } from '../model/types';

/** Screen transform: screen = plan · scale + offset (pixels). */
export interface Viewport {
  readonly scale: number;
  readonly ox: number;
  readonly oy: number;
}

export const MIN_SCALE = 8;
export const MAX_SCALE = 800;

export const toScreen = (v: Viewport, p: Vec2): Vec2 => ({ x: p.x * v.scale + v.ox, y: p.y * v.scale + v.oy });
export const toPlan = (v: Viewport, s: Vec2): Vec2 => ({ x: (s.x - v.ox) / v.scale, y: (s.y - v.oy) / v.scale });

/** Zoom by `factor` keeping the plan point under the cursor fixed. */
export function zoomAt(v: Viewport, cursor: Vec2, factor: number): Viewport {
  const scale = Math.min(MAX_SCALE, Math.max(MIN_SCALE, v.scale * factor));
  const anchor = toPlan(v, cursor);
  return { scale, ox: cursor.x - anchor.x * scale, oy: cursor.y - anchor.y * scale };
}

export const pan = (v: Viewport, dx: number, dy: number): Viewport => ({ ...v, ox: v.ox + dx, oy: v.oy + dy });

export interface Bounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

export function boundsOf(points: Iterable<Vec2>): Bounds | null {
  let b: Bounds | null = null;
  for (const p of points) {
    b = b
      ? { minX: Math.min(b.minX, p.x), minY: Math.min(b.minY, p.y), maxX: Math.max(b.maxX, p.x), maxY: Math.max(b.maxY, p.y) }
      : { minX: p.x, minY: p.y, maxX: p.x, maxY: p.y };
  }
  return b;
}

/** Viewport that fits `bounds` into a width × height screen with a margin. */
export function fitBounds(bounds: Bounds | null, width: number, height: number, margin = 60): Viewport {
  const b = bounds ?? { minX: -5, minY: -5, maxX: 5, maxY: 5 };
  const w = Math.max(1, b.maxX - b.minX);
  const h = Math.max(1, b.maxY - b.minY);
  const scale = Math.min(MAX_SCALE, Math.max(MIN_SCALE, Math.min((width - 2 * margin) / w, (height - 2 * margin) / h)));
  return {
    scale,
    ox: width / 2 - ((b.minX + b.maxX) / 2) * scale,
    oy: height / 2 - ((b.minY + b.maxY) / 2) * scale,
  };
}
