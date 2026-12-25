import { useEffect } from 'react';
import { debounce, savePlan } from '../store/persistence';
import { usePlanStore } from '../store/planStore';

/** Save the plan to browser storage shortly after every change. */
export function useAutosave(delayMs = 600) {
  useEffect(() => {
    const save = debounce(savePlan, delayMs);
    const unsubscribe = usePlanStore.subscribe((state, prev) => {
      const changed = state.plan !== prev.plan || (prev.pending && !state.pending);
      if (changed && !state.pending) save(state.plan);
    });
    return () => {
      unsubscribe();
      save.cancel();
    };
  }, [delayMs]);
}
