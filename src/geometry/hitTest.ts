import { ceilingEdgeHit, isCeilingPanel } from '../model/ceiling';
import { itemContains } from '../model/items';
import { drawOrder } from '../model/platform';
import { openingCenter } from '../model/openings';
import { findNodeNear, wallEnds } from '../model/queries';
import type { Id, Opening, Plan, Vec2 } from '../model/types';
import { footprintPolygon, wallFootprint } from './footprint';
import { findRooms, type Room } from './rooms';
import { distance, dot, pointInPolygon, projectOnSegment, sub } from './vec';
import { openingFrame } from './wallPieces';

/** How far in front of and behind the wall an opening's 2D symbol reaches (door swing, shutter box). */
function symbolReach(o: Opening): number {
  return o.kind === 'window' ? 0.25 : Math.min(o.width, 0.9);
}

/** Whether `p` is on the opening's drawn symbol, not only on the wall line. */
function onOpeningSymbol(plan: Plan, o: Opening, p: Vec2): boolean {
  const { center, dir, normal, thickness } = openingFrame(plan, o);
  const rel = sub(p, center);
  return Math.abs(dot(rel, dir)) <= o.width / 2 && Math.abs(dot(rel, normal)) <= thickness / 2 + symbolReach(o);
}

export type Hit =
  | { kind: 'node'; id: Id }
  | { kind: 'opening'; id: Id }
  | { kind: 'item'; id: Id }
  | { kind: 'wall'; id: Id }
  | { kind: 'room'; id: string }
  | { kind: 'none' };

/** What is under a plan point; `radius` is the pick tolerance in metres. */
export function hitTest(plan: Plan, p: Vec2, radius: number, rooms: readonly Room[] = findRooms(plan)): Hit {
  const node = findNodeNear(plan, p, radius);
  if (node) return { kind: 'node', id: node.id };

  for (const o of Object.values(plan.openings)) {
    if (distance(openingCenter(plan, o), p) <= Math.max(radius, o.width / 2)) {
      const wall = plan.walls[o.wallId]!;
      const { a, b } = wallEnds(plan, wall);
      const onWall = distance(projectOnSegment(p, a, b).point, p) <= Math.max(radius, wall.thickness / 2);
      if (onWall) return { kind: 'opening', id: o.id };
    }
  }

  // Most recently added items sit on top.
  const items = drawOrder(Object.values(plan.items));
  for (let i = items.length - 1; i >= 0; i--) {
    const item = items[i]!;
    if (!itemContains(item, p, radius * 0.5)) continue;
    if (isCeilingPanel(item) && !ceilingEdgeHit(item, (shrunk) => itemContains(shrunk, p, radius * 0.5))) continue;
    return { kind: 'item', id: item.id };
  }

  // Door swings and garage-door boxes drawn beside the wall are clickable too.
  for (const o of Object.values(plan.openings)) {
    if (onOpeningSymbol(plan, o, p)) return { kind: 'opening', id: o.id };
  }

  for (const wall of Object.values(plan.walls)) {
    const { a, b } = wallEnds(plan, wall);
    const inside = pointInPolygon(p, footprintPolygon(wallFootprint(plan, wall)));
    if (inside || distance(projectOnSegment(p, a, b).point, p) <= radius) return { kind: 'wall', id: wall.id };
  }

  const room = rooms.find((r) => pointInPolygon(p, r.inner));
  return room ? { kind: 'room', id: room.key } : { kind: 'none' };
}
