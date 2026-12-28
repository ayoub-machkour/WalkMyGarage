import { OPENING_DEFAULTS } from './defaults';
import { addOpening } from './openings';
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
