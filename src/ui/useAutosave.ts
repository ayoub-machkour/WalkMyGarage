import { useEffect } from 'react';
import { debounce, savePlan } from '../store/persistence';
import { usePlanStore } from '../store/planStore';

/** Save the plan to browser storage shortly after every change. */
export function useAutosave(delayMs = 600) {
  useEffect(() => {
    const save = debounce(savePlan, delayMs);
    return usePlanStore.subscribe((state, prev) => {
      if (state.plan !== prev.plan && !state.pending) save(state.plan);
    });
  }, [delayMs]);
}
