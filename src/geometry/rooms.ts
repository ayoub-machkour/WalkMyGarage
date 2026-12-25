import { getNode } from '../model/queries';
import type { Id, Plan, Vec2 } from '../model/types';
import { offsetLoop } from './offset';
import { centroid, signedArea } from './vec';

/** One directed side of a wall, as walked around a face. */
export interface HalfEdge {
  readonly wallId: Id;
  readonly from: Id;
  readonly to: Id;
}

export interface Face {
  readonly edges: readonly HalfEdge[];
  /** Centreline polygon (node positions in walk order). */
  readonly polygon: readonly Vec2[];
  readonly signedArea: number;
}

export interface Room {
  /** Stable key derived from the room's corner nodes (survives dimension edits). */
  readonly key: string;
  readonly edges: readonly HalfEdge[];
  readonly polygon: readonly Vec2[];
  /** Inner (finished-face) polygon, inset by half each wall's thickness. */
  readonly inner: readonly Vec2[];
  /** Net floor area in m². */
  readonly area: number;
  readonly center: Vec2;
}

/** Walk every face of the planar wall graph (each half-edge belongs to one face). */
export function findFaces(plan: Plan): Face[] {
  const outgoing = new Map<Id, { he: HalfEdge; angle: number }[]>();
  const push = (he: HalfEdge) => {
    const from = getNode(plan, he.from);
    const to = getNode(plan, he.to);
    const list = outgoing.get(he.from) ?? [];
    list.push({ he, angle: Math.atan2(to.y - from.y, to.x - from.x) });
    outgoing.set(he.from, list);
  };
  for (const w of Object.values(plan.walls)) {
    push({ wallId: w.id, from: w.a, to: w.b });
    push({ wallId: w.id, from: w.b, to: w.a });
  }
  for (const list of outgoing.values()) list.sort((p, q) => p.angle - q.angle);

  const key = (he: HalfEdge) => `${he.wallId}:${he.from}`;
  const next = (he: HalfEdge): HalfEdge => {
    const list = outgoing.get(he.to)!;
    const twin = list.findIndex((o) => o.he.wallId === he.wallId && o.he.to === he.from);
    return list[(twin - 1 + list.length) % list.length]!.he;
  };

  const visited = new Set<string>();
  const faces: Face[] = [];
  for (const list of outgoing.values()) {
    for (const { he: start } of list) {
      if (visited.has(key(start))) continue;
      const edges: HalfEdge[] = [];
      let he = start;
      while (!visited.has(key(he))) {
        visited.add(key(he));
        edges.push(he);
        he = next(he);
      }
      const polygon = edges.map((e) => {
        const n = getNode(plan, e.from);
        return { x: n.x, y: n.y };
      });
      faces.push({ edges, polygon, signedArea: signedArea(polygon) });
    }
  }
  return faces;
}

const MIN_ROOM_AREA = 0.05;

/**
 * Bounded faces wind with positive signed area in plan coordinates (y down);
 * the unbounded outside of each structure has negative area.
 */
export function isRoomFace(face: Face): boolean {
  return face.signedArea > MIN_ROOM_AREA;
}

export function roomKey(face: Face): string {
  return [...new Set(face.edges.map((e) => e.from))].sort().join('|');
}

export function findRooms(plan: Plan): Room[] {
  return findFaces(plan)
    .filter(isRoomFace)
    .map((face) => {
      // For positive-area faces perp(edge) points into the room.
      const inner = offsetLoop(
        face.polygon,
        face.edges.map((e) => plan.walls[e.wallId]!.thickness / 2),
      );
      return {
        key: roomKey(face),
        edges: face.edges,
        polygon: face.polygon,
        inner,
        area: Math.abs(signedArea(inner)),
        center: centroid(inner),
      };
    });
}

/** Outside loops of each structure (one per connected group of walls). */
export function exteriorFaces(plan: Plan): Face[] {
  return findFaces(plan).filter((f) => f.signedArea < -MIN_ROOM_AREA);
}
