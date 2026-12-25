import { wallEnds } from '../model/queries';
import type { Id, Item, Plan, Vec2 } from '../model/types';
import { cross, distance, dot, normalize, sub } from './vec';

/** Item types that are screens, and types people sit on. */
const SCREENS = new Set(['tv', 'tv-stand']);
const SEATS = new Set(['chair', 'bistro-chair', 'stool', 'bench', 'armchair', 'sofa']);

/** Furthest comfortable viewing distance, in screen widths (a 1.25 m screen reaches 7.5 m). */
const REACH_PER_WIDTH = 6;
/** Closer than this, a wall-mounted screen is too steep to watch. */
const MIN_DISTANCE = 1;
/** Widest angle off the screen's axis that still gives a readable picture. */
export const VIEW_HALF_ANGLE = (60 * Math.PI) / 180;

export interface ScreenView {
  id: Id;
  at: Vec2;
  /** Unit direction the screen faces. */
  facing: Vec2;
  reach: number;
}

export interface SeatView {
  id: Id;
  at: Vec2;
  /** The screen this seat watches best (nearest visible), or null. */
  screen: Id | null;
}

export interface TvCoverage {
  screens: ScreenView[];
  seats: SeatView[];
}

/** Item front (local +z) in plan coordinates: rotation is clockwise on screen. */
const front = (item: Item): Vec2 => ({ x: -Math.sin(item.rotation), y: Math.cos(item.rotation) });

function screenView(item: Item): ScreenView {
  return { id: item.id, at: { x: item.x, y: item.y }, facing: front(item), reach: item.width * REACH_PER_WIDTH };
}

/**
 * Where segment p→q crosses segment a→b: the parameter along a→b (0..1), or null.
 * Touching at the very ends counts, so sightlines cannot slip through wall joints.
 */
function crossing(p: Vec2, q: Vec2, a: Vec2, b: Vec2): number | null {
  const r = sub(q, p);
  const s = sub(b, a);
  const denom = cross(r, s);
  if (Math.abs(denom) < 1e-12) return null;
  const ap = sub(a, p);
  const t = cross(ap, s) / denom;
  const u = cross(ap, r) / denom;
  return t > 1e-6 && t < 1 - 1e-6 && u >= -1e-9 && u <= 1 + 1e-9 ? u : null;
}

/**
 * Whether a wall blocks the line of sight between two points. Clear glass walls and
 * openings (doors, windows, a raised shutter) let the view through.
 */
export function sightBlocked(plan: Plan, from: Vec2, to: Vec2): boolean {
  const openings = Object.values(plan.openings);
  return Object.values(plan.walls).some((wall) => {
    if (wall.surface?.material === 'glass') return false;
    const { a, b } = wallEnds(plan, wall);
    const u = crossing(from, to, a, b);
    if (u === null) return false;
    const along = u * distance(a, b);
    return !openings.some((o) => o.wallId === wall.id && Math.abs(along - o.offset) <= o.width / 2);
  });
}

/** Whether a seat can watch a screen: in front of it, in range and with a clear line of sight. */
export function canWatch(plan: Plan, screen: ScreenView, seat: Vec2): boolean {
  const d = distance(screen.at, seat);
  if (d < MIN_DISTANCE || d > screen.reach) return false;
  const toSeat = normalize(sub(seat, screen.at));
  if (dot(toSeat, screen.facing) < Math.cos(VIEW_HALF_ANGLE)) return false;
  return !sightBlocked(plan, screen.at, seat);
}

/** Every screen's viewing zone, and for every seat the screen it watches (if any). */
export function tvCoverage(plan: Plan): TvCoverage {
  const items = Object.values(plan.items);
  const screens = items.filter((i) => SCREENS.has(i.type)).map(screenView);
  const seats = items
    .filter((i) => SEATS.has(i.type))
    .map((seat): SeatView => {
      const at = { x: seat.x, y: seat.y };
      const visible = screens.filter((s) => canWatch(plan, s, at));
      visible.sort((m, n) => distance(m.at, at) - distance(n.at, at));
      return { id: seat.id, at, screen: visible[0]?.id ?? null };
    });
  return { screens, seats };
}
