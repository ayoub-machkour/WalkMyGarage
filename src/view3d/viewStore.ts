import { create } from 'zustand';

const KEYS = { realistic: 'walkmygarage.view.realistic', cutaway: 'walkmygarage.view.cutaway' } as const;

function stored(key: string, fallback: boolean): boolean {
  try {
    const value = localStorage.getItem(key);
    return value === null ? fallback : value === 'on';
  } catch {
    return fallback;
  }
}

function remember(key: string, on: boolean) {
  try {
    localStorage.setItem(key, on ? 'on' : 'off');
  } catch {
    // Storage may be unavailable (private mode); the toggle still works for this session.
  }
}

/** 3D view preferences (not part of the plan file). */
interface ViewState {
  /** Use realistic furniture models where available. */
  realistic: boolean;
  /** Cut walls and openings at waist height to look into the rooms from above. */
  cutaway: boolean;
  toggleRealistic: () => void;
  toggleCutaway: () => void;
}

export const useViewStore = create<ViewState>()((set, get) => ({
  realistic: stored(KEYS.realistic, true),
  cutaway: stored(KEYS.cutaway, false),
  toggleRealistic: () => {
    const realistic = !get().realistic;
    remember(KEYS.realistic, realistic);
    set({ realistic });
  },
  toggleCutaway: () => {
    const cutaway = !get().cutaway;
    remember(KEYS.cutaway, cutaway);
    set({ cutaway });
  },
}));
