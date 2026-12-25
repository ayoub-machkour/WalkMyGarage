import type { Vec2 } from '../model/types';
import type { SweepRing } from './cornice';
import type { Prism } from './wallPieces';
import { signedArea } from './vec';

/**
 * Flat triangle soup in world coordinates. Plan (x, y) at height z maps to
 * world (x, z, y): y is up in 3D and plan y runs along world z.
 */
export type Triangles = number[];

const push = (out: Triangles, p: Vec2, z: number) => out.push(p.x, z, p.y);

function tri(out: Triangles, a: [Vec2, number], b: [Vec2, number], c: [Vec2, number]) {
  push(out, ...a);
  push(out, ...b);
  push(out, ...c);
}

/**
 * Convex prism, wound counter-clockwise from outside so normals point out.
 * The (x, y) → (x, z) mapping mirrors the plan, so a negative plan area is
 * the winding that reads counter-clockwise from above.
 */
export function prismTriangles(prism: Prism, out: Triangles = []): Triangles {
  const poly = signedArea(prism.polygon) <= 0 ? [...prism.polygon] : [...prism.polygon].reverse();
  const { z0, z1 } = prism;
  for (let i = 1; i < poly.length - 1; i++) {
    tri(out, [poly[0]!, z1], [poly[i]!, z1], [poly[i + 1]!, z1]);
    tri(out, [poly[0]!, z0], [poly[i + 1]!, z0], [poly[i]!, z0]);
  }
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i]!;
    const q = poly[(i + 1) % poly.length]!;
    tri(out, [p, z0], [q, z0], [q, z1]);
    tri(out, [p, z0], [q, z1], [p, z1]);
  }
  return out;
}

/** Skin between consecutive rings of a closed sweep (rendered double-sided). */
export function sweepTriangles(rings: readonly SweepRing[], out: Triangles = []): Triangles {
  for (let k = 0; k < rings.length - 1; k++) {
    const r0 = rings[k]!;
    const r1 = rings[k + 1]!;
    const n = Math.min(r0.loop.length, r1.loop.length);
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      tri(out, [r0.loop[i]!, r0.z], [r0.loop[j]!, r0.z], [r1.loop[j]!, r1.z]);
      tri(out, [r0.loop[i]!, r0.z], [r1.loop[j]!, r1.z], [r1.loop[i]!, r1.z]);
    }
  }
  return out;
}

/** Outward normal of the first triangle (for tests). */
export function triangleNormal(t: Triangles, index = 0): [number, number, number] {
  const o = index * 9;
  const ux = t[o + 3]! - t[o]!, uy = t[o + 4]! - t[o + 1]!, uz = t[o + 5]! - t[o + 2]!;
  const vx = t[o + 6]! - t[o]!, vy = t[o + 7]! - t[o + 1]!, vz = t[o + 8]! - t[o + 2]!;
  return [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
}
