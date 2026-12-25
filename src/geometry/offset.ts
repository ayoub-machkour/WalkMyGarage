import type { Vec2 } from '../model/types';
import { add, dot, lineIntersection, normalize, perp, scale, sub } from './vec';

/**
 * Offset a closed loop. Edge i runs from loop[i] to loop[i+1]; it is moved by
 * distances[i] along perp(edge direction). Corners are mitred; a 180° fold
 * (a wall spur) is capped with two points instead of an infinite mitre.
 */
export function offsetLoop(loop: readonly Vec2[], distances: readonly number[]): Vec2[] {
  const n = loop.length;
  const dirs = loop.map((p, i) => normalize(sub(loop[(i + 1) % n]!, p)));
  const out: Vec2[] = [];
  for (let i = 0; i < n; i++) {
    const prev = (i - 1 + n) % n;
    const p = loop[i]!;
    const dPrev = dirs[prev]!;
    const dNext = dirs[i]!;
    const onPrev = add(p, scale(perp(dPrev), distances[prev]!));
    const onNext = add(p, scale(perp(dNext), distances[i]!));
    if (dot(dPrev, dNext) < -0.999) {
      out.push(add(onPrev, scale(dPrev, Math.abs(distances[prev]!))));
      out.push(add(onNext, scale(dNext, -Math.abs(distances[i]!))));
      continue;
    }
    out.push(lineIntersection(onPrev, dPrev, onNext, dNext) ?? onNext);
  }
  return out;
}
