import type { Id, Plan } from './types';

/** Walls the owner marked fixed: they never move, change size or disappear. */
export function lockedWallIds(plan: Plan): Id[] {
  return Object.values(plan.walls)
    .filter((w) => w.locked)
    .map((w) => w.id);
}

/** Corner points that belong to at least one fixed wall. */
export function lockedNodeIds(plan: Plan): Set<Id> {
  const nodes = new Set<Id>();
  for (const w of Object.values(plan.walls)) {
    if (w.locked) {
      nodes.add(w.a);
      nodes.add(w.b);
    }
  }
  return nodes;
}

/** Whether `after` moved, resized, rewired or removed a fixed wall of `before`. */
export function breaksLocks(before: Plan, after: Plan): boolean {
  for (const w of Object.values(before.walls)) {
    if (!w.locked) continue;
    const next = after.walls[w.id];
    if (!next || next.a !== w.a || next.b !== w.b || next.thickness !== w.thickness || next.height !== w.height) return true;
    for (const id of [w.a, w.b]) {
      const was = before.nodes[id]!;
      const now = after.nodes[id];
      if (!now || now.x !== was.x || now.y !== was.y) return true;
    }
  }
  return false;
}

/** The edit, unless it would touch a fixed wall; then the plan stays as it was. */
export function keepLocks(before: Plan, after: Plan): Plan {
  return breaksLocks(before, after) ? before : after;
}

export function setWallsLocked(plan: Plan, ids: readonly Id[], locked: boolean): Plan {
  const walls = { ...plan.walls };
  for (const id of ids) {
    const w = walls[id];
    if (!w) continue;
    const { locked: _old, ...rest } = w;
    walls[id] = locked ? { ...rest, locked: true } : rest;
  }
  return { ...plan, walls };
}
