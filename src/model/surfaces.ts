import { derivePlanGeometry } from '../geometry/derive';
import { isGlass, type Surface } from './materials';
import type { Id, Plan, Wall } from './types';

/** Copy of `o` with `surface` set, or without the field when `surface` is null. */
function withSurface<T extends { readonly surface?: Surface }>(o: T, surface: Surface | null): T {
  const { surface: _old, ...rest } = o;
  return (surface ? { ...rest, surface } : rest) as T;
}

/** The material a wall shows: its own, else the plan's wall material. */
export function wallSurface(plan: Plan, wall: Wall): Surface {
  return wall.surface ?? plan.settings.wallSurface;
}

/** The material of a wall's inside face: its own, else the same as the outside. */
export function wallInner(plan: Plan, wall: Wall): Surface {
  return wall.inner ?? wallSurface(plan, wall);
}

export function setWallInner(plan: Plan, id: Id, surface: Surface | null): Plan {
  const wall = plan.walls[id];
  if (!wall) return plan;
  const { inner: _old, ...rest } = wall;
  return { ...plan, walls: { ...plan.walls, [id]: (surface ? { ...rest, inner: surface } : rest) as Wall } };
}

export function setWallSurface(plan: Plan, id: Id, surface: Surface | null): Plan {
  const wall = plan.walls[id];
  return wall ? { ...plan, walls: { ...plan.walls, [id]: withSurface(wall, surface) } } : plan;
}

/** Ids of the walls with the outside of the building on one face. All other walls (partitions, toilets) are inside on both faces. */
function exteriorWallIds(plan: Plan): Set<Id> {
  return new Set(derivePlanGeometry(plan).walls.filter((w) => w.exterior).map((w) => w.id));
}

/**
 * Give every outside wall the same outside finish: it becomes the plan default and per-wall choices are cleared.
 * Inside faces that followed the outside keep their look, so only the outside changes.
 * Walls inside the building (partitions) are not outside walls, so they keep both of their faces.
 */
export function setAllWallsSurface(plan: Plan, surface: Surface): Plan {
  const exterior = exteriorWallIds(plan);
  const walls = Object.fromEntries(
    Object.entries(plan.walls).map(([id, w]) => {
      if (!exterior.has(id)) return [id, { ...w, surface: wallSurface(plan, w), inner: wallInner(plan, w) } as Wall];
      const pinned = w.inner ? w : ({ ...w, inner: wallSurface(plan, w) } as Wall);
      return [id, withSurface(pinned, null)];
    }),
  );
  return { ...plan, walls, settings: { ...plan.settings, wallSurface: surface } };
}

/**
 * Give the inside of every wall the same finish. Outside walls change their inside face. Walls inside the
 * building show the room on both faces, so both change. A wall that is glass on both faces stays glass.
 */
export function setAllWallsInner(plan: Plan, surface: Surface): Plan {
  const exterior = exteriorWallIds(plan);
  const walls = Object.fromEntries(
    Object.entries(plan.walls).map(([id, w]) => {
      if (exterior.has(id)) return [id, { ...w, inner: surface } as Wall];
      if (isGlass(wallSurface(plan, w).material) && isGlass(wallInner(plan, w).material)) return [id, w];
      return [id, { ...w, surface, inner: surface } as Wall];
    }),
  );
  return { ...plan, walls };
}

export function setOpeningSurface(plan: Plan, id: Id, surface: Surface | null): Plan {
  const o = plan.openings[id];
  return o ? { ...plan, openings: { ...plan.openings, [id]: withSurface(o, surface) } } : plan;
}

export function setItemSurface(plan: Plan, id: Id, surface: Surface | null): Plan {
  const item = plan.items[id];
  return item ? { ...plan, items: { ...plan.items, [id]: withSurface(item, surface) } } : plan;
}
