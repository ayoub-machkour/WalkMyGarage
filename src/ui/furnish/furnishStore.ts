import { create } from 'zustand';
import { DEFAULT_FURNISH, type FurnishOptions } from '../../geometry/furnish';

/** Table-set options shared by the room panel and the Tables tool (not saved with the plan). */
interface FurnishState {
  options: FurnishOptions;
  set: (patch: Partial<FurnishOptions>) => void;
}

export const useFurnishStore = create<FurnishState>()((set) => ({
  options: DEFAULT_FURNISH,
  set: (patch) => set((s) => ({ options: { ...s.options, ...patch } })),
}));
