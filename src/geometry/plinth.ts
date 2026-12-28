import type { Plan, Vec2 } from '../model/types';
import { wallDirection, wallEnds, wallLength } from '../model/queries';

/** Darker, weathered stucco band along the foot of the left (west) walls, and a dark painted plinth below it. */
export const BAND_HEIGHT = 0.85;
export const PLINTH_HEIGHT = 0.25;

export interface FootStrip {
  /** Middle of the strip on the wall's outer face, in the plan. */
  readonly center: Vec2;
  /** Direction along the wall. */
  readonly dir: Vec2;
  /** Outward unit normal, away from the building. */
  readonly out: Vec2;
  readonly length: number;
  /** Wall thickness, so the cladding sits on the face. */
  readonly thickness: number;
}

/**
 * Where the foot of the ground floor on the left (west) side is dressed: every outer wall facing
 * west, cut around the doors and garage doors that reach the floor. Walls elsewhere are left alone.
 */
export function footStrips(plan: Plan): FootStrip[] {
  const nodes = Object.values(plan.nodes);
  if (!nodes.length) return [];
  const middle = { x: nodes.reduce((s, n) => s + n.x, 0) / nodes.length, y: nodes.reduce((s, n) => s + n.y, 0) / nodes.length };
  const strips: FootStrip[] = [];
  for (const wall of Object.values(plan.walls)) {
    if ((wall.elevation ?? 0) > 0.05) continue;
    const { a, b } = wallEnds(plan, wall);
    const dir = wallDirection(plan, wall);
    let out = { x: dir.y, y: -dir.x };
    const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    if (out.x * (mid.x - middle.x) + out.y * (mid.y - middle.y) < 0) out = { x: -out.x, y: -out.y };
    if (out.x > -0.7 || mid.x > middle.x) continue;
    const len = wallLength(plan, wall);
    const gaps = Object.values(plan.openings)
      .filter((o) => o.wallId === wall.id && o.sill < 0.3)
      .map((o) => [o.offset - o.width / 2 - 0.02, o.offset + o.width / 2 + 0.02] as const)
      .sort((p, q) => p[0] - q[0]);
    let at = 0;
    const add = (from: number, to: number) => {
      if (to - from < 0.05) return;
      const m = (from + to) / 2;
      strips.push({ center: { x: a.x + dir.x * m, y: a.y + dir.y * m }, dir, out, length: to - from, thickness: wall.thickness });
    };
    for (const [g0, g1] of gaps) {
      add(at, Math.min(g0, len));
      at = Math.max(at, g1);
    }
    add(at, len);
  }
  return strips;
}
