/** What the walker is asked to do right now, from the keyboard or the on-screen pad. */
export type WalkAction = 'forward' | 'back' | 'left' | 'right' | 'turnLeft' | 'turnRight' | 'run';

/** Keys by physical position (event.code), so WASD also works on an AZERTY keyboard (ZQSD). */
export const KEY_ACTIONS: Readonly<Record<string, WalkAction>> = {
  KeyW: 'forward',
  ArrowUp: 'forward',
  KeyS: 'back',
  ArrowDown: 'back',
  KeyA: 'left',
  KeyD: 'right',
  ArrowLeft: 'turnLeft',
  ArrowRight: 'turnRight',
  ShiftLeft: 'run',
  ShiftRight: 'run',
};

/** Actions currently held. Read every frame by the walk rig. */
export const held = new Set<WalkAction>();
