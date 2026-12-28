import { OPENING_DEFAULTS } from './defaults';
import { add, normalize, scale, sub } from '../geometry/vec';
import { addOpening, openingCenter } from './openings';
import { wallEnds } from './queries';
import { addWall } from './walls';
import type { Id, OpeningKind, Plan, PlanNode, Vec2 } from './types';

/** Wall left on each side of an opening placed without a wall. */
export const STUB_MARGIN = 0.05;

/** Length of the short wall a loose opening of this kind comes with. */
export const stubLength = (kind: OpeningKind): number => OPENING_DEFAULTS[kind].width + 2 * STUB_MARGIN;

/** Widest gap between two walls that a loose opening fills instead of bringing a wall of its own. */
const MAX_GAP = 3;
const LINE_TOLERANCE = 0.05;

interface Gap {
  readonly from: PlanNode;
  readonly to: PlanNode;
  /** Distance of the drop point from `from`, along the gap. */
  readonly at: number;
}

/** The free space between two wall ends on one horizontal or vertical line that contains `at`, if any. */
function findGap(plan: Plan, at: Vec2): Gap | null {
  const nodes = Object.values(plan.nodes);
  let best: Gap | null = null;
  for (const axis of ['x', 'y'] as const) {
    const cross = axis === 'x' ? 'y' : 'x';
    const line = nodes.filter((n) => Math.abs(n[cross] - at[cross]) <= LINE_TOLERANCE);
    const before = line.filter((n) => n[axis] < at[axis] - 1e-6).sort((p, q) => q[axis] - p[axis])[0];
    const after = line.filter((n) => n[axis] > at[axis] + 1e-6).sort((p, q) => p[axis] - q[axis])[0];
    if (!before || !after) continue;
    const length = after[axis] - before[axis];
    const joined = Object.values(plan.walls).some((w) => (w.a === before.id && w.b === after.id) || (w.a === after.id && w.b === before.id));
    if (joined || length < 0.2 || length > MAX_GAP) continue;
    const shortest = best ? Math.abs(best.to.x - best.from.x) + Math.abs(best.to.y - best.from.y) : Infinity;
    if (length < shortest) best = { from: before, to: after, at: at[axis] - before[axis] };
  }
  return best;
}

/**
 * A door, window or garage door dropped where there is no wall. Between two wall ends it fills the gap
 * exactly (a 0.8 m gap takes a 0.8 m door); on open ground it brings a short wall of its own, running
 * west to east and centred on `at`. Either way the wall made for it is marked as a stub.
 */
export function addOpeningWithWall(
  plan: Plan,
  kind: OpeningKind,
  at: Vec2,
): { plan: Plan; openingId: Id | null; wallId: Id | null } {
  const gap = findGap(plan, at);
  const half = stubLength(kind) / 2;
  const walled = gap
    ? addWall(plan, gap.from, gap.to)
    : addWall(plan, { x: at.x - half, y: at.y }, { x: at.x + half, y: at.y });
  const made = walled.wallIds.map((id) => walled.plan.walls[id]!);
  const wall = gap ? made.find((w) => [w.a, w.b].includes(gap.from.id) && [w.a, w.b].includes(gap.to.id)) : made[0];
  if (!wall) return { plan, openingId: null, wallId: null };
  const wallId = wall.id;
  const stubbed = { ...walled.plan, walls: { ...walled.plan.walls, [wallId]: { ...wall, stub: true } } };
  const before = new Set(Object.keys(stubbed.openings));
  const withDoor = addOpening(stubbed, wallId, kind, gap ? gap.at : half);
  const openingId = Object.keys(withDoor.openings).find((id) => !before.has(id)) ?? null;
  if (!openingId || !gap) return { plan: withDoor, openingId, wallId };
  // In a gap the opening takes the whole width available, up to its usual size.
  const length = Math.abs(gap.to.x - gap.from.x) + Math.abs(gap.to.y - gap.from.y);
  const o = withDoor.openings[openingId]!;
  const width = Math.min(OPENING_DEFAULTS[kind].width, length);
  const offset = Math.min(length - width / 2, Math.max(width / 2, gap.at));
  const openings = { ...withDoor.openings, [openingId]: { ...o, width, offset } };
  return { plan: { ...withDoor, openings }, openingId, wallId };
}

/** Smallest wall left on a side of a door that brought its own wall. */
export const MIN_SIDE = 0;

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
