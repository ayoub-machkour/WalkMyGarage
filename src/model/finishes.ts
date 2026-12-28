import type { Plan } from './types';

/** Floor finishes the user can pick per room. */
export type FloorFinish =
  | 'oak'
  | 'walnut'
  | 'stone'
  | 'marble'
  | 'terrazzo'
  | 'terrazzo-rose'
  | 'terrazzo-dark'
  | 'slate'
  | 'tiles-white'
  | 'ash-floor'
  | 'concrete'
  | 'epoxy'
  | 'zellige'
  | 'zellige-star'
  | 'zellige-diamond'
  | 'zellige-herringbone'
  | 'zellige-blue'
  | 'terracotta'
  | 'checker';

export const FLOOR_FINISHES: { id: FloorFinish; label: string }[] = [
  { id: 'oak', label: 'Oak planks' },
  { id: 'walnut', label: 'Dark walnut planks' },
  { id: 'stone', label: 'Beige stone tiles' },
  { id: 'marble', label: 'White marble slabs' },
  { id: 'terrazzo', label: 'Terrazzo' },
  { id: 'terrazzo-rose', label: 'Terrazzo, rose chips (photo)' },
  { id: 'terrazzo-dark', label: 'Terrazzo, dark large chips (photo)' },
  { id: 'slate', label: 'Black slate tiles (photo)' },
  { id: 'tiles-white', label: 'White ceramic tiles (photo)' },
  { id: 'ash-floor', label: 'Ash wood planks (photo)' },
  { id: 'concrete', label: 'Polished concrete' },
  { id: 'epoxy', label: 'Grey epoxy resin' },
  { id: 'zellige', label: 'Zellige, red and indigo squares' },
  { id: 'zellige-star', label: 'Zellige, eight-point stars' },
  { id: 'zellige-diamond', label: 'Zellige, green and white diamonds' },
  { id: 'zellige-herringbone', label: 'Zellige, green herringbone (bejmat)' },
  { id: 'zellige-blue', label: 'Zellige, Fès blue mosaic' },
  { id: 'terracotta', label: 'Terracotta tiles' },
  { id: 'checker', label: 'Black and white checker' },
];

export const isFloorFinish = (v: unknown): v is FloorFinish => FLOOR_FINISHES.some((f) => f.id === v);

export function floorOf(plan: Plan, roomKey: string): FloorFinish {
  return plan.roomFloors[roomKey] ?? plan.settings.defaultFloor;
}

export function setRoomFloor(plan: Plan, roomKey: string, finish: FloorFinish): Plan {
  return { ...plan, roomFloors: { ...plan.roomFloors, [roomKey]: finish } };
}
