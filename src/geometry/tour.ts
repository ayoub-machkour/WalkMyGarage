import type { Plan, Vec2 } from '../model/types';
import { findRooms, type Room } from './rooms';
import { distance, normalize, pointInPolygon, scale, add, sub } from './vec';
import { isFree, walkObstacles, type Obstacle } from './walk';
import { openingFrame } from './wallPieces';

/** Space kept around the camera while touring, a little more than a walking body. */
const CLEARANCE = 0.3;
/** Size of a path-finding cell, in metres. */
const CELL = 0.15;
/** Average speed between stops, a calm walking pace (the camera eases in and out, so the peak is higher). */
const SPEED = 0.55;
/** Seconds for the slow full turn at a stop (under 30 degrees a second at the fastest; a room with several stops turns faster), and the opening shot at the entrance. */
const LOOK_SECONDS = 28;
const LOOK_SECONDS_LONG_ROOM = 22;
/** A room longer than this gets a stop about every this many metres along its length. */
const STOP_SPACING = 8;
const INTRO_SECONDS = 4;
/** How far ahead (m) along the path the camera looks, so it turns before corners. */
const LOOK_AHEAD = 1.8;
/** Distance over which the view swings from the old heading to the new one. */
const TURN_IN = 3.5;
/** Metres of walking allowed per radian of turn (about 18 degrees a metre at most). */
const TURN_PER_RADIAN = 3.2;
const CORNER_RADIUS = 0.9;
/** The camera looks very slightly down, as a person does. */
export const TOUR_PITCH = -0.04;

export interface TourPose {
  x: number;
  y: number;
  /** Clockwise from north (up the plan), like the walker's. */
  yaw: number;
  pitch: number;
}

export interface Tour {
  /** Total length in seconds. */
  readonly duration: number;
  poseAt(t: number): TourPose;
  /** Key of the room the camera is in at that time, or null (in a doorway). */
  roomAt(t: number): string | null;
  /** Rooms in the order they are visited. */
  readonly rooms: readonly string[];
}

const TAU = Math.PI * 2;
const heading = (d: Vec2) => Math.atan2(d.x, -d.y);
const smooth = (t: number) => t * t * (3 - 2 * t);
const easeSine = (t: number) => (1 - Math.cos(Math.PI * t)) / 2;

/** Shortest signed turn from a to b. */
function turnBetween(a: number, b: number): number {
  return ((((b - a) % TAU) + 3 * Math.PI) % TAU) - Math.PI;
}

/* ---------- path finding on the free floor ---------- */

interface Grid {
  readonly x0: number;
  readonly y0: number;
  readonly w: number;
  readonly h: number;
  allowed(p: Vec2): boolean;
}

/** Where a camera may go: free of furniture and walls, inside a room or in a doorway. */
function makeGrid(plan: Plan, rooms: readonly Room[], obstacles: readonly Obstacle[]): Grid {
  const xs = rooms.flatMap((r) => r.inner.map((p) => p.x));
  const ys = rooms.flatMap((r) => r.inner.map((p) => p.y));
  const x0 = Math.min(...xs) - 0.5;
  const y0 = Math.min(...ys) - 0.5;
  const doorways = Object.values(plan.openings)
    .filter((o) => o.kind !== 'window')
    .map((o) => ({ ...openingFrame(plan, o), half: o.width / 2 }));
  const inDoorway = (p: Vec2) =>
    doorways.some((d) => {
      const rel = sub(p, d.center);
      return Math.abs(rel.x * d.dir.x + rel.y * d.dir.y) <= d.half && Math.abs(rel.x * d.normal.x + rel.y * d.normal.y) <= d.thickness / 2 + 0.45;
    });
  return {
    x0,
    y0,
    w: Math.ceil((Math.max(...xs) + 0.5 - x0) / CELL),
    h: Math.ceil((Math.max(...ys) + 0.5 - y0) / CELL),
    allowed: (p) => isFree(obstacles, p, CLEARANCE) && (rooms.some((r) => pointInPolygon(p, r.inner)) || inDoorway(p)),
  };
}

const centreOf = (g: Grid, i: number, j: number): Vec2 => ({ x: g.x0 + (i + 0.5) * CELL, y: g.y0 + (j + 0.5) * CELL });

/** Binary min-heap on cost, for A*. */
class Heap {
  private items: { cost: number; id: number }[] = [];
  get size() {
    return this.items.length;
  }
  push(cost: number, id: number) {
    const a = this.items;
    a.push({ cost, id });
    for (let i = a.length - 1; i > 0; ) {
      const parent = (i - 1) >> 1;
      if (a[parent]!.cost <= a[i]!.cost) break;
      [a[parent], a[i]] = [a[i]!, a[parent]!];
      i = parent;
    }
  }
  pop(): number {
    const a = this.items;
    const top = a[0]!;
    const last = a.pop()!;
    if (a.length) {
      a[0] = last;
      for (let i = 0; ; ) {
        const l = 2 * i + 1;
        const r = l + 1;
        let m = i;
        if (l < a.length && a[l]!.cost < a[m]!.cost) m = l;
        if (r < a.length && a[r]!.cost < a[m]!.cost) m = r;
        if (m === i) break;
        [a[m], a[i]] = [a[i]!, a[m]!];
        i = m;
      }
    }
    return top.id;
  }
}

function nearestAllowed(g: Grid, p: Vec2, cache: Map<number, boolean>): number | null {
  const ci = Math.round((p.x - g.x0) / CELL - 0.5);
  const cj = Math.round((p.y - g.y0) / CELL - 0.5);
  const ok = (i: number, j: number) => {
    if (i < 0 || j < 0 || i >= g.w || j >= g.h) return false;
    const id = j * g.w + i;
    let v = cache.get(id);
    if (v === undefined) cache.set(id, (v = g.allowed(centreOf(g, i, j))));
    return v;
  };
  for (let r = 0; r <= 12; r++) {
    for (let dj = -r; dj <= r; dj++) {
      for (let di = -r; di <= r; di++) {
        if (Math.max(Math.abs(di), Math.abs(dj)) === r && ok(ci + di, cj + dj)) return (cj + dj) * g.w + ci + di;
      }
    }
  }
  return null;
}

/** Shortest free route between two points (A* on the grid, ending on the nearest free spot), or null when there is none. */
function findPath(g: Grid, from: Vec2, to: Vec2, cache: Map<number, boolean>): Vec2[] | null {
  const start = nearestAllowed(g, from, cache);
  const goal = nearestAllowed(g, to, cache);
  if (start === null || goal === null) return null;
  const ok = (i: number, j: number) => {
    if (i < 0 || j < 0 || i >= g.w || j >= g.h) return false;
    const id = j * g.w + i;
    let v = cache.get(id);
    if (v === undefined) cache.set(id, (v = g.allowed(centreOf(g, i, j))));
    return v;
  };
  const gi = goal % g.w;
  const gj = Math.floor(goal / g.w);
  const octile = (i: number, j: number) => {
    const dx = Math.abs(i - gi);
    const dy = Math.abs(j - gj);
    return dx + dy + (Math.SQRT2 - 2) * Math.min(dx, dy);
  };
  const cost = new Map<number, number>([[start, 0]]);
  const from_ = new Map<number, number>();
  const open = new Heap();
  open.push(octile(start % g.w, Math.floor(start / g.w)), start);
  const closed = new Set<number>();
  while (open.size) {
    const cur = open.pop();
    if (closed.has(cur)) continue;
    closed.add(cur);
    if (cur === goal) break;
    const ci = cur % g.w;
    const cj = Math.floor(cur / g.w);
    for (let dj = -1; dj <= 1; dj++) {
      for (let di = -1; di <= 1; di++) {
        if (!di && !dj) continue;
        const ni = ci + di;
        const nj = cj + dj;
        if (!ok(ni, nj)) continue;
        // No cutting a corner between two blocked cells.
        if (di && dj && (!ok(ci + di, cj) || !ok(ci, cj + dj))) continue;
        const id = nj * g.w + ni;
        const next = cost.get(cur)! + (di && dj ? Math.SQRT2 : 1);
        if (next < (cost.get(id) ?? Infinity)) {
          cost.set(id, next);
          from_.set(id, cur);
          open.push(next + octile(ni, nj), id);
        }
      }
    }
  }
  if (!closed.has(goal)) return null;
  const cells: Vec2[] = [];
  for (let id: number | undefined = goal; id !== undefined; id = from_.get(id)) {
    cells.push(centreOf(g, id % g.w, Math.floor(id / g.w)));
  }
  cells.reverse();
  // Cell centres only: the exact start and end points may be blocked (a table in the room's middle).
  return cells;
}

const lengthOf = (pts: readonly Vec2[]) => pts.slice(1).reduce((s, p, i) => s + distance(pts[i]!, p), 0);

/** Whether the straight line between two points stays on allowed floor. */
function lineFree(g: Grid, a: Vec2, b: Vec2): boolean {
  const n = Math.max(1, Math.ceil(distance(a, b) / 0.08));
  for (let k = 1; k < n; k++) {
    if (!g.allowed({ x: a.x + ((b.x - a.x) * k) / n, y: a.y + ((b.y - a.y) * k) / n })) return false;
  }
  return true;
}

/** Drop the grid's zigzags: keep only the corners the route really needs. */
function straighten(g: Grid, pts: readonly Vec2[]): Vec2[] {
  const out = [pts[0]!];
  let i = 0;
  while (i < pts.length - 1) {
    let j = pts.length - 1;
    while (j > i + 1 && !lineFree(g, pts[i]!, pts[j]!)) j--;
    out.push(pts[j]!);
    i = j;
  }
  return out;
}

/** Evenly spaced points along a polyline. */
function densify(pts: readonly Vec2[], step = 0.1): Vec2[] {
  const out: Vec2[] = [pts[0]!];
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1]!;
    const b = pts[i]!;
    const n = Math.max(1, Math.ceil(distance(a, b) / step));
    for (let k = 1; k <= n; k++) out.push({ x: a.x + ((b.x - a.x) * k) / n, y: a.y + ((b.y - a.y) * k) / n });
  }
  return out;
}

/** Round the corners of a route with small curves, as a person turns rather than pivots. */
function roundCorners(pts: readonly Vec2[], radius: number): Vec2[] {
  if (pts.length < 3) return [...pts];
  const out: Vec2[] = [pts[0]!];
  for (let i = 1; i < pts.length - 1; i++) {
    const a = pts[i - 1]!;
    const p = pts[i]!;
    const b = pts[i + 1]!;
    const r1 = Math.min(radius, distance(a, p) / 2);
    const r2 = Math.min(radius, distance(p, b) / 2);
    const enter = add(p, scale(normalize(sub(a, p)), r1));
    const leave = add(p, scale(normalize(sub(b, p)), r2));
    for (let k = 0; k <= 6; k++) {
      const t = k / 6;
      const u = 1 - t;
      out.push({
        x: u * u * enter.x + 2 * u * t * p.x + t * t * leave.x,
        y: u * u * enter.y + 2 * u * t * p.y + t * t * leave.y,
      });
    }
  }
  out.push(pts[pts.length - 1]!);
  return out;
}

/** A smooth, evenly spaced route that stays clear of everything. */
function route(g: Grid, raw: readonly Vec2[]): Vec2[] {
  const sharp = straighten(g, raw);
  const smoothed = densify(roundCorners(sharp, CORNER_RADIUS));
  return smoothed.every((p) => g.allowed(p)) ? smoothed : densify(sharp);
}

/* ---------- the timeline ---------- */

interface Segment {
  readonly t0: number;
  readonly t1: number;
  readonly pose: (t: number) => TourPose;
}

function moveSegment(t0: number, pts: readonly Vec2[], entryYaw: number): Segment {
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1]! + distance(pts[i - 1]!, pts[i]!));
  const len = cum[cum.length - 1]!;
  const at = (s: number): Vec2 => {
    const c = Math.min(len, Math.max(0, s));
    let i = 1;
    while (i < cum.length - 1 && cum[i]! < c) i++;
    const span = cum[i]! - cum[i - 1]! || 1;
    const k = (c - cum[i - 1]!) / span;
    return { x: pts[i - 1]!.x + (pts[i]!.x - pts[i - 1]!.x) * k, y: pts[i - 1]!.y + (pts[i]!.y - pts[i - 1]!.y) * k };
  };
  const duration = Math.max(0.1, len / SPEED);
  return {
    t0,
    t1: t0 + duration,
    pose: (t) => {
      const s = len * easeSine(Math.min(1, Math.max(0, (t - t0) / duration)));
      const p = at(s);
      const ahead = at(Math.min(len, s + LOOK_AHEAD));
      const dir = distance(p, ahead) > 1e-6 ? sub(ahead, p) : sub(at(len), at(Math.max(0, len - 0.3)));
      const want = heading(dir);
      const swing = turnBetween(entryYaw, want);
      // A bigger turn takes a longer stretch of the walk, so the view never whips round.
      const yaw = entryYaw + swing * smooth(Math.min(1, s / Math.max(TURN_IN, Math.abs(swing) * TURN_PER_RADIAN)));
      return { x: p.x, y: p.y, yaw, pitch: TOUR_PITCH };
    },
  };
}

function lookSegment(t0: number, at: Vec2, yaw0: number, seconds: number): Segment {
  return {
    t0,
    t1: t0 + seconds,
    pose: (t) => ({ x: at.x, y: at.y, yaw: yaw0 + TAU * easeSine((t - t0) / seconds), pitch: TOUR_PITCH }),
  };
}

/** The point of a route where a segment hands over: its last pose's yaw. */
const endYaw = (seg: Segment) => seg.pose(seg.t1).yaw;

/** Where the camera stops to look around in a room: one in the middle, or several along a long room. */
function stopPoints(room: Room): Vec2[] {
  const xs = room.inner.map((p) => p.x);
  const ys = room.inner.map((p) => p.y);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const alongX = x1 - x0 >= y1 - y0;
  const length = alongX ? x1 - x0 : y1 - y0;
  const count = Math.max(1, Math.round(length / STOP_SPACING));
  if (count === 1) return [room.center];
  const points = Array.from({ length: count }, (_, i): Vec2 => {
    const along = (i + 0.5) / count;
    return alongX ? { x: x0 + (x1 - x0) * along, y: room.center.y } : { x: room.center.x, y: y0 + (y1 - y0) * along };
  }).filter((p) => pointInPolygon(p, room.inner));
  return points.length ? points : [room.center];
}

/** Where people come in: just inside an outside door (or the garage shutter) of the biggest such room. */
function entrance(plan: Plan, rooms: readonly Room[]): { at: Vec2; facing: Vec2; room: Room } | null {
  let best: { at: Vec2; facing: Vec2; room: Room } | null = null;
  for (const o of Object.values(plan.openings)) {
    if (o.kind === 'window') continue;
    const f = openingFrame(plan, o);
    const reach = f.thickness / 2 + 0.4;
    const sideA = add(f.center, scale(f.normal, reach));
    const sideB = add(f.center, scale(f.normal, -reach));
    const roomA = rooms.find((r) => pointInPolygon(sideA, r.inner));
    const roomB = rooms.find((r) => pointInPolygon(sideB, r.inner));
    if (!!roomA === !!roomB) continue; // inside both (between rooms) or outside both
    const room = (roomA ?? roomB)!;
    const inward = roomA ? f.normal : scale(f.normal, -1);
    if (!best || room.area > best.room.area) {
      best = { at: add(f.center, scale(inward, f.thickness / 2 + 0.9)), facing: inward, room };
    }
  }
  return best;
}

/**
 * An automatic walk-through: in through the front, a stop in every reachable room where the
 * camera turns all the way round, and smooth, collision-free routes between them.
 * Null when the plan has no room to show.
 */
export function buildTour(plan: Plan): Tour | null {
  const rooms = findRooms(plan);
  if (rooms.length === 0) return null;
  const obstacles = walkObstacles(plan);
  const grid = makeGrid(plan, rooms, obstacles);
  const cache = new Map<number, boolean>();

  const door = entrance(plan, rooms);
  const first = door?.room ?? [...rooms].sort((a, b) => b.area - a.area)[0]!;
  const startAt = door?.at ?? first.center;
  const startCell = nearestAllowed(grid, startAt, cache);
  if (startCell === null) return null;
  const start = centreOf(grid, startCell % grid.w, Math.floor(startCell / grid.w));

  // The entrance room first (its stop nearest the door), then the nearest unvisited stop each time.
  interface Stop {
    room: Room;
    at: Vec2;
    look: number;
  }
  const targets: Stop[] = rooms.flatMap((room) => {
    const points = stopPoints(room);
    return points.map((at) => ({ room, at, look: points.length > 1 ? LOOK_SECONDS_LONG_ROOM : LOOK_SECONDS }));
  });
  const nearDoor = targets
    .filter((t) => t.room === first)
    .sort((a, b) => distance(a.at, start) - distance(b.at, start))[0]!;
  const todo = targets.filter((t) => t !== nearDoor);
  const stops: { stop: Stop; path: Vec2[] }[] = [{ stop: nearDoor, path: findPath(grid, start, nearDoor.at, cache) ?? [start] }];
  let here = stops[0]!.path[stops[0]!.path.length - 1]!;
  while (todo.length) {
    let best: { index: number; path: Vec2[]; len: number } | null = null;
    for (const [index, target] of todo.entries()) {
      const path = findPath(grid, here, target.at, cache);
      if (!path) continue;
      const len = lengthOf(path);
      if (!best || len < best.len) best = { index, path, len };
    }
    if (!best) break; // the rest cannot be reached (no door)
    stops.push({ stop: todo.splice(best.index, 1)[0]!, path: best.path });
    here = best.path[best.path.length - 1]!;
  }

  const segments: Segment[] = [];
  let t = 0;
  let yaw = door ? heading(door.facing) : heading(sub(first.center, start));
  let pos = start;
  const dwell = (seg: Segment) => {
    segments.push(seg);
    t = seg.t1;
    yaw = endYaw(seg);
  };
  // A moment to take in the entrance, then every stop.
  const introYaw = yaw;
  dwell({ t0: 0, t1: INTRO_SECONDS, pose: () => ({ x: start.x, y: start.y, yaw: introYaw, pitch: TOUR_PITCH }) });
  const visited: string[] = [];
  for (const { stop, path } of stops) {
    const target = path[path.length - 1]!;
    if (distance(pos, target) > 0.05) {
      const seg = moveSegment(t, route(grid, path), yaw);
      segments.push(seg);
      t = seg.t1;
      yaw = endYaw(seg);
      pos = target;
    }
    dwell(lookSegment(t, pos, yaw, stop.look));
    if (!visited.includes(stop.room.key)) visited.push(stop.room.key);
  }

  const duration = t;
  const poseAt = (time: number): TourPose => {
    const c = Math.min(duration, Math.max(0, time));
    const seg = segments.find((s) => c <= s.t1) ?? segments[segments.length - 1]!;
    return seg.pose(c);
  };
  return {
    duration,
    poseAt,
    rooms: visited,
    roomAt: (time) => {
      const p = poseAt(time);
      return rooms.find((r) => pointInPolygon(p, r.inner))?.key ?? null;
    },
  };
}
