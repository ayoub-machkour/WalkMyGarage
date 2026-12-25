import { ShapeUtils, Vector2 } from 'three';
import type { Triangles } from '../geometry/mesh';
import { signedArea } from '../geometry/vec';
import type { Vec2 } from '../model/types';

/** Possibly concave polygon extruded between two heights (floors, roof slab). */
export function slabTriangles(polygon: readonly Vec2[], z0: number, z1: number, out: Triangles = []): Triangles {
  // Negative plan area reads counter-clockwise from above after the (x,y)→(x,z) mirror.
  const poly = signedArea(polygon) <= 0 ? [...polygon] : [...polygon].reverse();
  const faces = ShapeUtils.triangulateShape(poly.map((p) => new Vector2(p.x, p.y)), []);
  const v = (p: Vec2, z: number) => out.push(p.x, z, p.y);
  // triangulateShape returns triangles with the contour's winding, which is
  // counter-clockwise in plan space; plan→world mirrors, so reverse for "up".
  for (const [a = 0, b = 0, c = 0] of faces) {
    v(poly[a]!, z1);
    v(poly[c]!, z1);
    v(poly[b]!, z1);
    v(poly[a]!, z0);
    v(poly[b]!, z0);
    v(poly[c]!, z0);
  }
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i]!;
    const q = poly[(i + 1) % poly.length]!;
    v(p, z0);
    v(q, z0);
    v(q, z1);
    v(p, z0);
    v(q, z1);
    v(p, z1);
  }
  return out;
}
