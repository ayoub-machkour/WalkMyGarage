import type { Opening, Plan, Vec2 } from '../model/types';
import { findRooms } from './rooms';
import { add, dot, pointInPolygon, scale } from './vec';
import { openingFrame } from './wallPieces';

export interface DoorLeaf {
  /** Hinge point on the wall face the door swings towards. */
  readonly hinge: Vec2;
  /** Unit direction from the hinge to the latch when the door is closed. */
  readonly closed: Vec2;
  /** Unit normal of the side the door swings to. */
  readonly towards: Vec2;
  readonly width: number;
}

/** Hinge and swing directions of a door, shared by the 2D symbol and the 3D leaf. */
export function doorLeaf(plan: Plan, o: Opening): DoorLeaf {
  const { center, dir, normal, thickness } = openingFrame(plan, o);
  const towards = scale(normal, o.flip ? -1 : 1);
  const closed = scale(dir, o.hingeAtEnd ? -1 : 1);
  const hinge = add(add(center, scale(closed, -o.width / 2)), scale(towards, thickness / 2));
  return { hinge, closed, towards, width: o.width };
}

/** Leaf direction (unit) when open by `angle` radians. */
export function leafDirection(leaf: DoorLeaf, angle: number): Vec2 {
  return add(scale(leaf.closed, Math.cos(angle)), scale(leaf.towards, Math.sin(angle)));
}

export type SwingSide = 'inside' | 'outside';

/** Whether the door swings into a room or out of the building; null on inner walls or open plans. */
export function swingSide(plan: Plan, o: Opening): SwingSide | null {
  const { center, normal, thickness } = openingFrame(plan, o);
  const rooms = findRooms(plan);
  const probe = (sign: number) => {
    const p = add(center, scale(normal, sign * (thickness / 2 + 0.3)));
    return rooms.some((r) => pointInPolygon(p, r.inner));
  };
  const front = probe(o.flip ? -1 : 1);
  const back = probe(o.flip ? 1 : -1);
  if (front === back) return null;
  return front ? 'inside' : 'outside';
}

/**
 * Right-hand direction of someone on the swing side looking at the door.
 * Plan y points down the screen, so the right hand is perp(facing), not its mirror.
 */
function viewerRight(leaf: DoorLeaf): Vec2 {
  const facing = scale(leaf.towards, -1);
  return { x: -facing.y, y: facing.x };
}

/** True when the hinge is on the right, as seen from the side the door opens to. */
export function hingeOnRight(plan: Plan, o: Opening): boolean {
  const leaf = doorLeaf(plan, o);
  // The hinge sits at -closed from the door centre.
  return -dot(leaf.closed, viewerRight(leaf)) > 0;
}

/** The `hingeAtEnd` value that puts the hinge on the requested hand. */
export function hingeAtEndFor(plan: Plan, o: Opening, right: boolean): boolean {
  return hingeOnRight(plan, o) === right ? o.hingeAtEnd : !o.hingeAtEnd;
}
