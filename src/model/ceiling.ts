import type { Item } from './types';

/** Ceiling panels (coffered ceilings) sit above everything and must never block clicks on what is below. */
export const isCeilingPanel = (item: Item): boolean => item.type === 'coffered-ceiling';

/** Objects that give light (the 3D view lights the room from the nearest ones). */
export const LIGHT_TYPES = new Set(['pendant-lamp', 'downlight', 'wall-sconce']);
export const isLight = (item: Item): boolean => LIGHT_TYPES.has(item.type);

/** How many cells a ceiling splits into along a side, aiming for squares of about `cell` metres. */
export function cofferCells(length: number, cell = 1.1): number {
  return Math.max(1, Math.round(length / cell));
}

/** Click picking: a ceiling is only hit near its edge, so the floor plan below stays workable. */
export function ceilingEdgeHit(item: Item, inside: (shrunk: Item) => boolean): boolean {
  const band = 0.3;
  return !inside({ ...item, width: Math.max(0.01, item.width - band * 2), depth: Math.max(0.01, item.depth - band * 2) });
}
