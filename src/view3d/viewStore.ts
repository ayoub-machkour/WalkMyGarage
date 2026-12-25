import { create } from 'zustand';

const KEY = 'walkmygarage.view.realistic';

function initialRealistic(): boolean {
  try {
    return localStorage.getItem(KEY) !== 'off';
  } catch {
    return true;
  }
}

/** 3D view preferences (not part of the plan file). */
interface ViewState {
  /** Use realistic furniture models where available. */
  realistic: boolean;
  toggleRealistic: () => void;
}

export const useViewStore = create<ViewState>()((set, get) => ({
  realistic: initialRealistic(),
  toggleRealistic: () => {
    const realistic = !get().realistic;
    try {
      localStorage.setItem(KEY, realistic ? 'on' : 'off');
    } catch {
      // Storage may be unavailable (private mode); the toggle still works for this session.
    }
    set({ realistic });
  },
}));
