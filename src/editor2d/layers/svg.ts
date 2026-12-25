import type { Vec2 } from '../../model/types';
import { toScreen, type Viewport } from '../viewport';

/** SVG `points` attribute for a plan polygon. */
export function points(vp: Viewport, poly: readonly Vec2[]): string {
  return poly
    .map((p) => {
      const s = toScreen(vp, p);
      return `${s.x.toFixed(1)},${s.y.toFixed(1)}`;
    })
    .join(' ');
}

/** Lengths are shown in metres with the unit, like "4.50 m". */
export const fmt = (metres: number) => `${metres.toFixed(2)} m`;

/** Angle in degrees for text along a direction, flipped so it never reads upside down. */
export function readableAngle(dir: Vec2): number {
  let deg = (Math.atan2(dir.y, dir.x) * 180) / Math.PI;
  if (deg > 90) deg -= 180;
  if (deg <= -90) deg += 180;
  return deg;
}
