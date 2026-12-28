import { add, dot, scale, sub } from '../geometry/vec';
import { OPENING_DEFAULTS } from './defaults';
import { LIMITS } from './limits';
import { newId } from './ids';
import { deleteWall } from './walls';
import { getWall, wallDirection, wallEnds, wallLength } from './queries';
import type { Id, Opening, OpeningKind, Plan, Vec2 } from './types';

const EDGE_CLEARANCE = 0.05;

/** Keep an opening fully inside its wall. */
export function clampOffset(wallLen: number, width: number, offset: number): number {
  const half = width / 2 + EDGE_CLEARANCE;
  if (wallLen <= 2 * half) return wallLen / 2;
  return Math.min(wallLen - half, Math.max(half, offset));
}

export function openingCenter(plan: Plan, opening: Opening): Vec2 {
  const wall = getWall(plan, opening.wallId);
  const { a } = wallEnds(plan, wall);
  return add(a, scale(wallDirection(plan, wall), opening.offset));
}

/** Offset along a wall of the projection of a world point. */
export function offsetOf(plan: Plan, wallId: Id, p: Vec2): number {
  const wall = getWall(plan, wallId);
  const { a } = wallEnds(plan, wall);
  return dot(sub(p, a), wallDirection(plan, wall));
}

export function addOpening(
  plan: Plan,
  wallId: Id,
  kind: OpeningKind,
  offset: number,
  id: Id = newId(kind),
): Plan {
  const wall = getWall(plan, wallId);
  const defaults = OPENING_DEFAULTS[kind];
  const width = Math.min(defaults.width, Math.max(0.3, wallLength(plan, wall) - 0.1));
  const opening: Opening = {
    id,
    wallId,
    kind,
    width,
    height: Math.min(defaults.height, wall.height - 0.05),
    sill: defaults.sill,
    flip: false,
    hingeAtEnd: false,
    openAngle: 0,
    closed: false,
    infill: 'none',
    offset: clampOffset(wallLength(plan, wall), width, offset),
  };
  return { ...plan, openings: { ...plan.openings, [id]: opening } };
}

export type OpeningPatch = Partial<Omit<Opening, 'id' | 'wallId'>>;

export function updateOpening(plan: Plan, id: Id, patch: OpeningPatch): Plan {
  const current = plan.openings[id];
  if (!current) return plan;
  let wall = getWall(plan, current.wallId);
  const merged = { ...current, ...patch };
  // A taller opening lifts the wall to fit it, so the height is never silently capped.
  const needed = Math.min(20, merged.sill + merged.height);
  let walls = plan.walls;
  if (patch.height !== undefined && needed > wall.height) {
    wall = { ...wall, height: needed };
    walls = { ...plan.walls, [wall.id]: wall };
  }
  const len = wallLength(plan, wall);
  const width = Math.max(0.2, Math.min(merged.width, len - 0.1, LIMITS.openingSize));
  const height = Math.max(0.2, Math.min(merged.height, wall.height));
  const sill = Math.max(0, Math.min(merged.sill, wall.height - height));
  const openAngle = Math.max(0, Math.min(180, merged.openAngle));
  const { rollerBox, ...rest } = merged;
  const next: Opening = { ...rest, ...(rollerBox === false ? { rollerBox: false } : {}), width, height, sill, openAngle, offset: clampOffset(len, width, merged.offset) };
  return { ...plan, walls, openings: { ...plan.openings, [id]: next } };
}

export function deleteOpening(plan: Plan, id: Id): Plan {
  if (!plan.openings[id]) return plan;
  const { [id]: _removed, ...rest } = plan.openings;
  const gone = { ...plan, openings: rest };
  // A wall made only to hold this opening goes away with it, unless something else uses it.
  const wallId = plan.openings[id]!.wallId;
  const wall = plan.walls[wallId];
  if (wall?.stub && !Object.values(rest).some((o) => o.wallId === wallId)) return deleteWall(gone, wallId);
  return gone;
}

/** Re-clamp every opening after walls change length. */
export function reclampOpenings(plan: Plan): Plan {
  let changed = false;
  const openings: Record<Id, Opening> = {};
  for (const o of Object.values(plan.openings)) {
    const wall = plan.walls[o.wallId];
    if (!wall) {
      changed = true;
      continue;
    }
    const offset = clampOffset(wallLength(plan, wall), o.width, o.offset);
    if (offset !== o.offset) changed = true;
    openings[o.id] = offset === o.offset ? o : { ...o, offset };
  }
  return changed ? { ...plan, openings } : plan;
}
