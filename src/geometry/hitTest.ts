import { itemContains } from '../model/items';
import { openingCenter } from '../model/openings';
import { findNodeNear, wallEnds } from '../model/queries';
import type { Id, Plan, Vec2 } from '../model/types';
import { footprintPolygon, wallFootprint } from './footprint';
import { findRooms, type Room } from './rooms';
import { distance, pointInPolygon, projectOnSegment } from './vec';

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
  const items = Object.values(plan.items);
  for (let i = items.length - 1; i >= 0; i--) {
    if (itemContains(items[i]!, p, radius * 0.5)) return { kind: 'item', id: items[i]!.id };
  }

  for (const wall of Object.values(plan.walls)) {
    const { a, b } = wallEnds(plan, wall);
    const inside = pointInPolygon(p, footprintPolygon(wallFootprint(plan, wall)));
    if (inside || distance(projectOnSegment(p, a, b).point, p) <= radius) return { kind: 'wall', id: wall.id };
  }

  const room = rooms.find((r) => pointInPolygon(p, r.inner));
  return room ? { kind: 'room', id: room.key } : { kind: 'none' };
}
