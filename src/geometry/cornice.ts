import type { CorniceProfile, CorniceSettings, Plan, Vec2 } from '../model/types';
import { offsetLoop } from './offset';
import { exteriorFaces, findRooms, type HalfEdge } from './rooms';

/** Cross-section point: `out` from the wall face, `up` from the molding base. */
export interface ProfilePoint {
  readonly out: number;
  readonly up: number;
}

const ARC_STEPS = 8;

function arc(steps: number, fn: (t: number) => ProfilePoint): ProfilePoint[] {
  return Array.from({ length: steps + 1 }, (_, i) => fn(i / steps));
}

/** Closed cross-section, starting and ending on the wall face (out = 0). */
export function profilePoints(kind: CorniceProfile, height: number, projection: number): ProfilePoint[] {
  const H = height;
  const P = projection;
  switch (kind) {
    case 'flat':
      return [{ out: 0, up: 0 }, { out: P, up: 0 }, { out: P, up: H }, { out: 0, up: H }];
    case 'step':
      return [
        { out: 0, up: 0 },
        { out: P * 0.4, up: 0 },
        { out: P * 0.4, up: H * 0.35 },
        { out: P * 0.7, up: H * 0.35 },
        { out: P * 0.7, up: H * 0.7 },
        { out: P, up: H * 0.7 },
        { out: P, up: H },
        { out: 0, up: H },
      ];
    case 'cove':
      // Concave quarter circle, plus a small fillet band on top.
      return [
        { out: 0, up: 0 },
        ...arc(ARC_STEPS, (t) => {
          const a = (t * Math.PI) / 2;
          return { out: P * 0.9 * (1 - Math.cos(a)), up: H * 0.85 * Math.sin(a) };
        }).slice(1),
        { out: P, up: H * 0.85 },
        { out: P, up: H },
        { out: 0, up: H },
      ];
    case 'ogee':
      // Bead, S-shaped cyma curve, then a crowning fillet.
      return [
        { out: 0, up: 0 },
        { out: P * 0.08, up: 0 },
        { out: P * 0.08, up: H * 0.1 },
        ...arc(ARC_STEPS, (t) => ({
          out: P * 0.08 + P * 0.82 * (0.5 - 0.5 * Math.cos(Math.PI * t)),
          up: H * 0.1 + H * 0.72 * t,
        })).slice(1),
        { out: P, up: H * 0.82 },
        { out: P, up: H },
        { out: 0, up: H },
      ];
  }
}

/** One ring of the sweep: a closed plan loop at a fixed height. */
export interface SweepRing {
  readonly loop: readonly Vec2[];
  readonly z: number;
}

export interface CorniceRun {
  readonly kind: 'exterior' | 'interior';
  readonly rings: readonly SweepRing[];
}

/**
 * Sweep the profile around a closed face. `sign` is +1 when perp(edge) points
 * towards the side the molding should project into, -1 otherwise.
 */
function sweep(
  plan: Plan,
  polygon: readonly Vec2[],
  edges: readonly HalfEdge[],
  sign: 1 | -1,
  base: number,
  profile: readonly ProfilePoint[],
): SweepRing[] {
  const halfs = edges.map((e) => plan.walls[e.wallId]!.thickness / 2);
  return profile.map((p) => ({
    loop: offsetLoop(polygon, halfs.map((h) => sign * (h + p.out))),
    z: base + p.up,
  }));
}

export function corniceRuns(plan: Plan, settings: CorniceSettings = plan.settings.cornice): CorniceRun[] {
  const profile = profilePoints(settings.profile, settings.height, settings.projection);
  const heightOf = (edges: readonly HalfEdge[], pick: (hs: number[]) => number) =>
    pick(edges.map((e) => (plan.walls[e.wallId]!.elevation ?? 0) + plan.walls[e.wallId]!.height));
  const runs: CorniceRun[] = [];
  if (settings.exterior) {
    for (const face of exteriorFaces(plan)) {
      // Outer faces have negative area: perp(edge) points into the void outside.
      const top = heightOf(face.edges, (hs) => Math.max(...hs));
      runs.push({ kind: 'exterior', rings: sweep(plan, face.polygon, face.edges, 1, top - settings.height, profile) });
    }
  }
  if (settings.interior) {
    for (const room of findRooms(plan)) {
      const top = heightOf(room.edges, (hs) => Math.min(...hs));
      runs.push({ kind: 'interior', rings: sweep(plan, room.polygon, room.edges, 1, top - settings.height, profile) });
    }
  }
  return runs;
}
