import type { Id, Plan, Vec2 } from '../model/types';
import { footprintPolygon, junctionHubs, wallFootprint, type JunctionHub } from './footprint';
import { exteriorFaces, findRooms, type Room } from './rooms';
import { normalize, perp, sub } from './vec';
import { wallPieces, type Prism } from './wallPieces';

export interface WallGeometry {
  readonly id: Id;
  readonly footprint: readonly Vec2[];
  readonly pieces: readonly Prism[];
  /** Unit normal pointing to the outside of the building (or the wall's left side). */
  readonly outward: Vec2;
  readonly exterior: boolean;
}

export interface PlanGeometry {
  readonly walls: readonly WallGeometry[];
  readonly hubs: readonly JunctionHub[];
  readonly rooms: readonly Room[];
}

/** Everything both views need, computed once per plan change. */
export function derivePlanGeometry(plan: Plan): PlanGeometry {
  const outside = new Map<Id, Vec2>();
  for (const face of exteriorFaces(plan)) {
    for (const he of face.edges) {
      const from = plan.nodes[he.from]!;
      const to = plan.nodes[he.to]!;
      // Outer faces have negative area, so perp(edge) points into the outside.
      outside.set(he.wallId, perp(normalize(sub(to, from))));
    }
  }
  const walls = Object.values(plan.walls).map((wall): WallGeometry => {
    const a = plan.nodes[wall.a]!;
    const b = plan.nodes[wall.b]!;
    const ext = outside.get(wall.id);
    return {
      id: wall.id,
      footprint: footprintPolygon(wallFootprint(plan, wall)),
      pieces: wallPieces(plan, wall),
      outward: ext ?? perp(normalize(sub(b, a))),
      exterior: ext !== undefined,
    };
  });
  return { walls, hubs: junctionHubs(plan), rooms: findRooms(plan) };
}

/**
 * +1 if the outside of the building is on the wall's left (+perp a→b) side,
 * -1 if on its right, 0 for interior walls.
 */
/** Which long face of a wall is its inside: +1 for the left face (seen from corner a to b), -1 for the right one. Interior walls: the right one. */
export function insideFaceSign(plan: Plan, wall: WallGeometry): 1 | -1 {
  const w = plan.walls[wall.id];
  if (!w || !wall.exterior) return -1;
  const left = perp(normalize(sub(plan.nodes[w.b]!, plan.nodes[w.a]!)));
  // The outward direction points away from the building: the inside is the other face.
  return wall.outward.x * left.x + wall.outward.y * left.y > 0 ? -1 : 1;
}

export function exteriorSide(plan: Plan, wallId: Id): -1 | 0 | 1 {
  const w = derivePlanGeometry(plan).walls.find((g) => g.id === wallId);
  const wall = plan.walls[wallId];
  if (!w || !wall || !w.exterior) return 0;
  const left = perp(normalize(sub(plan.nodes[wall.b]!, plan.nodes[wall.a]!)));
  return w.outward.x * left.x + w.outward.y * left.y > 0 ? 1 : -1;
}
