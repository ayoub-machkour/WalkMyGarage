import { OPENING_DEFAULTS } from './defaults';
import { add, normalize, scale, sub } from '../geometry/vec';
import { addOpening, openingCenter } from './openings';
import { wallEnds } from './queries';
import { addWall } from './walls';
import type { Id, OpeningKind, Plan, Vec2 } from './types';

/** Wall left on each side of an opening placed without a wall. */
export const STUB_MARGIN = 0.05;

/** Length of the short wall a loose opening of this kind comes with. */
export const stubLength = (kind: OpeningKind): number => OPENING_DEFAULTS[kind].width + 2 * STUB_MARGIN;

/**
 * A door, window or garage door dropped where there is no wall: it brings its own short wall,
 * running west to east and centred on `at`, so the opening never has to wait for a drawn wall.
 */
export function addOpeningWithWall(
  plan: Plan,
  kind: OpeningKind,
  at: Vec2,
): { plan: Plan; openingId: Id | null; wallId: Id | null } {
  const half = stubLength(kind) / 2;
  const walled = addWall(plan, { x: at.x - half, y: at.y }, { x: at.x + half, y: at.y });
  const wallId = walled.wallIds[0];
  if (!wallId) return { plan, openingId: null, wallId: null };
  const first = walled.plan.walls[wallId]!;
  walled.plan = { ...walled.plan, walls: { ...walled.plan.walls, [wallId]: { ...first, stub: true } } };
  const before = new Set(Object.keys(walled.plan.openings));
  const next = addOpening(walled.plan, wallId, kind, half);
  const openingId = Object.keys(next.openings).find((id) => !before.has(id)) ?? null;
  return { plan: next, openingId, wallId };
}

/** Smallest wall left on a side of a door that brought its own wall. */
export const MIN_SIDE = 0.05;

export interface StubSizes {
  readonly width: number;
  /** Wall to the left of the door (towards the start of the wall). */
  readonly left: number;
  /** Wall to the right of the door. */
  readonly right: number;
}

/** Door width and the wall on each side of a door that brought its own wall; null when the wall was drawn by hand. */
export function stubSizes(plan: Plan, openingId: Id): StubSizes | null {
  const o = plan.openings[openingId];
  const wall = o && plan.walls[o.wallId];
  if (!o || !wall?.stub) return null;
  const { a, b } = wallEnds(plan, wall);
  const length = Math.hypot(b.x - a.x, b.y - a.y);
  return { width: o.width, left: o.offset - o.width / 2, right: length - o.offset - o.width / 2 };
}

/**
 * Resize a door that brought its own wall: the door stays where it is, the wall grows or shrinks
 * on each side. Does nothing for a wall drawn by hand.
 */
export function resizeStubDoor(plan: Plan, openingId: Id, patch: Partial<StubSizes>): Plan {
  const current = stubSizes(plan, openingId);
  const o = plan.openings[openingId];
  if (!current || !o) return plan;
  const width = Math.max(0.2, patch.width ?? current.width);
  const left = Math.max(MIN_SIDE, patch.left ?? current.left);
  const right = Math.max(MIN_SIDE, patch.right ?? current.right);
  const wall = plan.walls[o.wallId]!;
  const { a, b } = wallEnds(plan, wall);
  const u = normalize(sub(b, a));
  const center = openingCenter(plan, o);
  const nodes = {
    ...plan.nodes,
    [wall.a]: { ...plan.nodes[wall.a]!, ...sub(center, scale(u, width / 2 + left)) },
    [wall.b]: { ...plan.nodes[wall.b]!, ...add(center, scale(u, width / 2 + right)) },
  };
  const openings = { ...plan.openings, [openingId]: { ...o, width, offset: left + width / 2 } };
  return { ...plan, nodes, openings };
}
