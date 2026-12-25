/** Bounded undo/redo stacks of immutable snapshots. */
export interface History<T> {
  readonly past: readonly T[];
  readonly future: readonly T[];
}

export const HISTORY_LIMIT = 150;

export const emptyHistory = <T>(): History<T> => ({ past: [], future: [] });

export function record<T>(history: History<T>, snapshot: T): History<T> {
  const past = [...history.past, snapshot];
  return { past: past.slice(-HISTORY_LIMIT), future: [] };
}

export function undo<T>(history: History<T>, current: T): { history: History<T>; value: T } | null {
  const previous = history.past[history.past.length - 1];
  if (previous === undefined) return null;
  return {
    value: previous,
    history: { past: history.past.slice(0, -1), future: [current, ...history.future] },
  };
}

export function redo<T>(history: History<T>, current: T): { history: History<T>; value: T } | null {
  const next = history.future[0];
  if (next === undefined) return null;
  return {
    value: next,
    history: { past: [...history.past, current], future: history.future.slice(1) },
  };
}
