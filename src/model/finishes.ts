import type { Plan } from './types';

/** Floor finishes the user can pick per room. */
export type FloorFinish = 'oak' | 'stone' | 'terrazzo' | 'concrete' | 'zellige' | 'terracotta';

export const FLOOR_FINISHES: { id: FloorFinish; label: string }[] = [
  { id: 'oak', label: 'Oak planks' },
  { id: 'stone', label: 'Beige stone tiles' },
  { id: 'terrazzo', label: 'Terrazzo' },
  { id: 'concrete', label: 'Polished concrete' },
  { id: 'zellige', label: 'Zellige tiles' },
  { id: 'terracotta', label: 'Terracotta tiles' },
];

export const isFloorFinish = (v: unknown): v is FloorFinish => FLOOR_FINISHES.some((f) => f.id === v);

export function floorOf(plan: Plan, roomKey: string): FloorFinish {
  return plan.roomFloors[roomKey] ?? plan.settings.defaultFloor;
}

export function setRoomFloor(plan: Plan, roomKey: string, finish: FloorFinish): Plan {
  return { ...plan, roomFloors: { ...plan.roomFloors, [roomKey]: finish } };
}
