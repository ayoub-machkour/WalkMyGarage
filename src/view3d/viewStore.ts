import { create } from 'zustand';
import { walkStart } from '../geometry/walk';
import type { Plan } from '../model/types';
import type { CameraView } from './cameraViews';
import { held } from './walkInput';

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

export interface TourState {
  playing: boolean;
  /** Playback speed (1 = normal). */
  speed: number;
  /** Seconds into the tour, and its total length. */
  time: number;
  duration: number;
  /** Name of the room being shown. */
  caption: string;
  /** Bumped to make the camera jump to `time` (seeking or restarting). */
  seek: number;
}

const FRESH_TOUR: TourState = { playing: true, speed: 1, time: 0, duration: 0, caption: '', seek: 0 };

/** 3D view preferences (not part of the plan file). */
interface ViewState {
  /** Use realistic furniture models where available. */
  realistic: boolean;
  /** Cut walls and openings at waist height to look into the rooms from above. */
  cutaway: boolean;
  /** Last camera view asked for; the nonce lets the same view be asked again. */
  view: { name: CameraView; nonce: number } | null;
  /** First-person walk through the plan. */
  walking: boolean;
  /** Where the walker is: plan position and looking direction (see WalkStart.yaw). */
  walker: { x: number; y: number; yaw: number } | null;
  /** Automatic tour: the camera walks through the rooms by itself. */
  touring: boolean;
  tour: TourState;
  startTour: () => void;
  toggleTourPlay: () => void;
  restartTour: () => void;
  seekTour: (time: number) => void;
  setTourSpeed: (speed: number) => void;
  /** Called by the tour camera several times a second. */
  reportTour: (patch: Partial<Pick<TourState, 'time' | 'duration' | 'caption' | 'playing'>>) => void;
  startWalk: (plan: Plan) => void;
  stopWalk: () => void;
  setWalker: (walker: { x: number; y: number; yaw: number }) => void;
  toggleRealistic: () => void;
  toggleCutaway: () => void;
  requestView: (name: CameraView) => void;
}

export const useViewStore = create<ViewState>()((set, get) => ({
  realistic: stored(KEYS.realistic, true),
  cutaway: stored(KEYS.cutaway, false),
  view: null,
  walking: false,
  walker: null,
  touring: false,
  tour: FRESH_TOUR,
  startTour: () => set({ touring: true, walking: false, walker: null, view: null, tour: { ...FRESH_TOUR, seek: get().tour.seek + 1 } }),
  toggleTourPlay: () => {
    const { tour } = get();
    // At the end, play starts again from the beginning.
    const again = !tour.playing && tour.duration > 0 && tour.time >= tour.duration - 0.05;
    set({ tour: { ...tour, playing: !tour.playing, ...(again ? { time: 0, seek: tour.seek + 1 } : {}) } });
  },
  restartTour: () => set({ tour: { ...get().tour, playing: true, time: 0, seek: get().tour.seek + 1 } }),
  seekTour: (time) => set({ tour: { ...get().tour, time, seek: get().tour.seek + 1 } }),
  setTourSpeed: (speed) => set({ tour: { ...get().tour, speed } }),
  reportTour: (patch) => set({ tour: { ...get().tour, ...patch } }),
  startWalk: (plan) => set({ walking: true, touring: false, walker: walkStart(plan), view: null }),
  // Leaving the walk glides back out to the overview.
  stopWalk: () => get().requestView('overview'),
  setWalker: (walker) => set({ walker }),
  // Asking for any camera view ends the walk (the camera glides out from where you stand).
  requestView: (name) => {
    held.clear();
    set({ walking: false, touring: false, walker: null, view: { name, nonce: (get().view?.nonce ?? 0) + 1 } });
  },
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
