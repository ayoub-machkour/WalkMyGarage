import { create } from 'zustand';
import { samplePlan } from '../model/samples';
import type { Id, Plan } from '../model/types';
import { emptyHistory, record, redo, undo, type History } from './history';
import { loadSavedPlan } from './persistence';

export type Tool = 'select' | 'wall' | 'rect' | 'block' | 'door' | 'window' | 'shutter' | 'calibrate';

export type Selection =
  | { kind: 'wall'; id: Id }
  | { kind: 'node'; id: Id }
  | { kind: 'opening'; id: Id }
  | { kind: 'room'; id: string }
  | { kind: 'item'; id: Id }
  | null;

export interface PlanState {
  plan: Plan;
  history: History<Plan>;
  /** Snapshot taken when a drag started; committed as one undo step. */
  pending: Plan | null;
  selection: Selection;
  tool: Tool;
  /** Apply an edit as its own undo step. */
  apply: (edit: (plan: Plan) => Plan) => void;
  /** Start a continuous edit (drag); intermediate states are not recorded. */
  begin: () => void;
  /** Apply an edit during a continuous edit. */
  preview: (edit: (plan: Plan) => Plan) => void;
  /** Finish the continuous edit, recording one undo step if anything changed. */
  commit: () => void;
  undo: () => void;
  redo: () => void;
  load: (plan: Plan) => void;
  select: (selection: Selection) => void;
  setTool: (tool: Tool) => void;
}

/** Drop a selection whose target no longer exists. */
function validSelection(plan: Plan, selection: Selection): Selection {
  if (!selection) return null;
  switch (selection.kind) {
    case 'wall':
      return plan.walls[selection.id] ? selection : null;
    case 'node':
      return plan.nodes[selection.id] ? selection : null;
    case 'opening':
      return plan.openings[selection.id] ? selection : null;
    case 'item':
      return plan.items[selection.id] ? selection : null;
    case 'room':
      return selection;
  }
}

export function createPlanStore(initial: Plan) {
  return create<PlanState>()((set, get) => ({
    plan: initial,
    history: emptyHistory<Plan>(),
    pending: null,
    selection: null,
    tool: 'select',

    apply: (edit) => {
      const { plan, history, selection } = get();
      const next = edit(plan);
      if (next === plan) return;
      set({ plan: next, history: record(history, plan), selection: validSelection(next, selection) });
    },
    begin: () => set((s) => ({ pending: s.pending ?? s.plan })),
    preview: (edit) => set((s) => ({ plan: edit(s.plan) })),
    commit: () => {
      const { pending, plan, history, selection } = get();
      if (!pending) return;
      set({
        pending: null,
        history: pending === plan ? history : record(history, pending),
        selection: validSelection(plan, selection),
      });
    },
    undo: () => {
      const { history, plan, selection } = get();
      const step = undo(history, plan);
      if (step) set({ plan: step.value, history: step.history, selection: validSelection(step.value, selection) });
    },
    redo: () => {
      const { history, plan, selection } = get();
      const step = redo(history, plan);
      if (step) set({ plan: step.value, history: step.history, selection: validSelection(step.value, selection) });
    },
    load: (plan) => set((s) => ({ plan, history: record(s.history, s.plan), selection: null, pending: null })),
    select: (selection) => set({ selection }),
    setTool: (tool) => set({ tool }),
  }));
}

export const usePlanStore = createPlanStore(loadSavedPlan() ?? samplePlan());
