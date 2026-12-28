import { ShapeUtils, Vector2 } from 'three';
import { wallFootprint } from '../geometry/footprint';
import type { Triangles } from '../geometry/mesh';
import { add, dot, normalize, perp, scale, sub } from '../geometry/vec';
import { openingsOnWall, wallEnds, wallsAtNode } from '../model/queries';
import type { Plan, Vec2, Wall } from '../model/types';

type V3 = readonly [number, number, number];

/** Plan point at height z → world coordinates (y up). */
const w3 = (p: Vec2, z: number): V3 => [p.x, z, p.y];

/** Push a triangle, flipping it if needed so its normal agrees with `facing`. */
function tri(out: Triangles, a: V3, b: V3, c: V3, facing: V3) {
  const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  const n = [u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!];
  const agrees = n[0]! * facing[0] + n[1]! * facing[1] + n[2]! * facing[2] >= 0;
  out.push(...a, ...(agrees ? b : c), ...(agrees ? c : b));
}

function quad(out: Triangles, a: V3, b: V3, c: V3, d: V3, facing: V3) {
  tri(out, a, b, c, facing);
  tri(out, a, c, d, facing);
}

interface Gap {
  s0: number;
  s1: number;
  z0: number;
  z1: number;
}

/**
 * One wall as a seamless closed surface: each long face is a single polygon
 * (doors as notches, windows as holes), plus top, jamb reveals and free ends.
 * Avoiding stacked blocks removes T-junction cracks between pieces.
 */
export function wallTriangles(plan: Plan, wall: Wall, out: Triangles = [], innerFace?: { sign: 1 | -1; out: Triangles }): Triangles {
  const { a, b } = wallEnds(plan, wall);
  const fp = wallFootprint(plan, wall);
  const u = normalize(sub(b, a));
  const n = perp(u);
  const half = wall.thickness / 2;
  // A lifted wall keeps its height: bottom at `bot`, top at `h`.
  const bot = wall.elevation ?? 0;
  const h = bot + wall.height;
  const along = (p: Vec2) => dot(sub(p, a), u);

  const gaps: Gap[] = openingsOnWall(plan, wall.id)
    .map((o) => ({
      s0: o.offset - o.width / 2,
      s1: o.offset + o.width / 2,
      z0: Math.max(bot, o.sill),
      z1: Math.min(h, o.sill + o.height),
    }))
    .filter((g) => g.z1 > g.z0 + 1e-6);

  const face = (sign: 1 | -1, from: number, to: number) => {
    const base = add(a, scale(n, sign * half));
    const inside = gaps.filter((g) => g.s0 > from + 1e-6 && g.s1 < to - 1e-6);
    // Contour in (s, z): bottom edge with door notches, then up and back along the top.
    const contour: Vector2[] = [new Vector2(from, bot)];
    for (const g of inside.filter((g) => g.z0 <= bot + 1e-6)) {
      contour.push(new Vector2(g.s0, bot), new Vector2(g.s0, g.z1), new Vector2(g.s1, g.z1), new Vector2(g.s1, bot));
    }
    contour.push(new Vector2(to, bot), new Vector2(to, h), new Vector2(from, h));
    const holes = inside
      .filter((g) => g.z0 > bot + 1e-6)
      .map((g) => [new Vector2(g.s0, g.z0), new Vector2(g.s1, g.z0), new Vector2(g.s1, g.z1), new Vector2(g.s0, g.z1)]);
    const points = [...contour, ...holes.flat()];
    const facing: V3 = [n.x * sign, 0, n.y * sign];
    const at = (i: number): V3 => w3(add(base, scale(u, points[i]!.x)), points[i]!.y);
    const target = innerFace && innerFace.sign === sign ? innerFace.out : out;
    for (const [i = 0, j = 0, k = 0] of ShapeUtils.triangulateShape(contour, holes)) tri(target, at(i), at(j), at(k), facing);
  };

  face(1, along(fp.aLeft), along(fp.bLeft));
  face(-1, along(fp.aRight), along(fp.bRight));
  quad(out, w3(fp.aLeft, h), w3(fp.bLeft, h), w3(fp.bRight, h), w3(fp.aRight, h), [0, 1, 0]);

  // Free ends get a cap; joined ends are hidden inside the neighbouring wall.
  if (wallsAtNode(plan, wall.a).length === 1) {
    quad(out, w3(fp.aLeft, bot), w3(fp.aRight, bot), w3(fp.aRight, h), w3(fp.aLeft, h), [-u.x, 0, -u.y]);
  }
  if (wallsAtNode(plan, wall.b).length === 1) {
    quad(out, w3(fp.bLeft, bot), w3(fp.bRight, bot), w3(fp.bRight, h), w3(fp.bLeft, h), [u.x, 0, u.y]);
  }

  // Reveals: the faces inside each opening.
  const L = (s: number) => add(add(a, scale(n, half)), scale(u, s));
  const R = (s: number) => add(add(a, scale(n, -half)), scale(u, s));
  for (const g of gaps) {
    quad(out, w3(L(g.s0), g.z0), w3(R(g.s0), g.z0), w3(R(g.s0), g.z1), w3(L(g.s0), g.z1), [u.x, 0, u.y]);
    quad(out, w3(L(g.s1), g.z0), w3(R(g.s1), g.z0), w3(R(g.s1), g.z1), w3(L(g.s1), g.z1), [-u.x, 0, -u.y]);
    quad(out, w3(L(g.s0), g.z1), w3(L(g.s1), g.z1), w3(R(g.s1), g.z1), w3(R(g.s0), g.z1), [0, -1, 0]);
    if (g.z0 > bot + 1e-6) quad(out, w3(L(g.s0), g.z0), w3(L(g.s1), g.z0), w3(R(g.s1), g.z0), w3(R(g.s0), g.z0), [0, 1, 0]);
  }
  return out;
}
