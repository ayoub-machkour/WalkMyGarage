import type { Surface } from './materials';
import type { OpeningKind, Plan, PlanSettings } from './types';

export const DEFAULT_SETTINGS: PlanSettings = {
  defaultWallHeight: 3.0,
  defaultWallThickness: 0.2,
  gridSize: 0.01,
  showRoof: false,
  roofThickness: 0.25,
  cornice: {
    exterior: true,
    interior: false,
    profile: 'ogee',
    height: 0.35,
    projection: 0.25,
    color: '#efe6d6',
  },
  wallSurface: { material: 'paint', color: '#f4efe7' },
  defaultFloor: 'oak',
};

export const DOOR_DEFAULTS = { width: 0.9, height: 2.1, sill: 0 } as const;
export const WINDOW_DEFAULTS = { width: 1.2, height: 1.3, sill: 0.9 } as const;
export const SHUTTER_DEFAULTS = { width: 2.7, height: 3.0, sill: 0 } as const;

/** Material of an opening's main part when none is chosen. */
export const OPENING_SURFACES: Record<OpeningKind, Surface> = {
  door: { material: 'oak', color: null },
  window: { material: 'paint', color: '#f7f3ec' },
  shutter: { material: 'aluminium', color: null },
};

/** What an item looks like when painted without first picking a material. */
export const ITEM_PAINT: Surface = { material: 'paint', color: null };

export const OPENING_DEFAULTS = { door: DOOR_DEFAULTS, window: WINDOW_DEFAULTS, shutter: SHUTTER_DEFAULTS } as const;

export function emptyPlan(name = 'Untitled plan'): Plan {
  return {
    version: 1,
    name,
    nodes: {},
    walls: {},
    openings: {},
    items: {},
    roomNames: {},
    roomFloors: {},
    settings: DEFAULT_SETTINGS,
    underlay: null,
  };
}
