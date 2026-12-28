import { create } from 'zustand';
import { samplePlan } from '../model/samples';
import type { Id, Plan } from '../model/types';
import { emptyHistory, record, redo, undo, type History } from './history';
import { loadSavedPlan } from './persistence';

export type Tool = 'select' | 'wall' | 'rect' | 'block' | 'tables' | 'door' | 'window' | 'shutter' | 'calibrate' | 'measure';

export type Selection =
  | { kind: 'wall'; id: Id }
  | { kind: 'node'; id: Id }
  | { kind: 'opening'; id: Id }
  | { kind: 'room'; id: string }
  | { kind: 'item'; id: Id }
  /** One kind of window of the upper floors (id is `big`, `shutter`, `side` or `stair`). */
  | { kind: 'facade'; id: string }
  | null;

/** Kinds that can be multi-selected with Shift-click. */
export type GroupKind = 'wall' | 'item';

export interface PlanState {
  plan: Plan;
  history: History<Plan>;
  /** Snapshot taken when a drag started; committed as one undo step. */
  pending: Plan | null;
  selection: Selection;
  /** Further walls or objects selected with Shift-click, of the same kind as `selection`. */
  group: readonly Id[];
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
  /** Shift-click: add a wall or object to the selection, or take it out again. */
  toggleSelect: (kind: GroupKind, id: Id) => void;
  /** Select several walls or objects at once (drag rectangle, select all, fresh copies). */
  selectMany: (kind: GroupKind, ids: readonly Id[]) => void;
  setTool: (tool: Tool) => void;
}

/** Every selected wall or object id of `kind`: the main selection first, then the group. */
export function selectedIds(state: Pick<PlanState, 'selection' | 'group'>, kind: GroupKind): Id[] {
  return state.selection?.kind === kind ? [state.selection.id, ...state.group] : [];
}

/** Keep only group members that still exist. */
function validGroup(plan: Plan, selection: Selection, group: readonly Id[]): readonly Id[] {
  if (!selection || group.length === 0) return group.length ? [] : group;
  const table = selection.kind === 'wall' ? plan.walls : selection.kind === 'item' ? plan.items : null;
  if (!table) return [];
  const kept = group.filter((id) => table[id]);
  return kept.length === group.length ? group : kept;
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
    case 'facade':
      return plan.settings.upper?.on ? selection : null;
  }
}

export function createPlanStore(initial: Plan) {
  return create<PlanState>()((set, get) => ({
    plan: initial,
    history: emptyHistory<Plan>(),
    pending: null,
    selection: null,
    group: [],
    tool: 'select',

    apply: (edit) => {
      const { plan, history, selection } = get();
      const next = edit(plan);
      if (next === plan) return;
      const valid = validSelection(next, selection);
      set({ plan: next, history: record(history, plan), selection: valid, group: validGroup(next, valid, get().group) });
    },
    begin: () => set((s) => ({ pending: s.pending ?? s.plan })),
    preview: (edit) => set((s) => ({ plan: edit(s.plan) })),
    commit: () => {
      const { pending, plan, history, selection, group } = get();
      if (!pending) return;
      const valid = validSelection(plan, selection);
      set({
        pending: null,
        history: pending === plan ? history : record(history, pending),
        selection: valid,
        group: validGroup(plan, valid, group),
      });
    },
    undo: () => {
      const { history, plan, selection } = get();
      const step = undo(history, plan);
      if (step) {
        const valid = validSelection(step.value, selection);
        set({ plan: step.value, history: step.history, selection: valid, group: validGroup(step.value, valid, get().group) });
      }
    },
    redo: () => {
      const { history, plan, selection } = get();
      const step = redo(history, plan);
      if (step) {
        const valid = validSelection(step.value, selection);
        set({ plan: step.value, history: step.history, selection: valid, group: validGroup(step.value, valid, get().group) });
      }
    },
    load: (plan) => set((s) => ({ plan, history: record(s.history, s.plan), selection: null, group: [], pending: null })),
    select: (selection) => set({ selection, group: [] }),
    toggleSelect: (kind, id) => {
      const { selection, group } = get();
      if (selection?.kind !== kind) return set({ selection: { kind, id }, group: [] });
      if (selection.id === id) {
        // Removing the main selection promotes the next one.
        const [next, ...rest] = group;
        return set({ selection: next ? { kind, id: next } : null, group: rest });
      }
      set({ group: group.includes(id) ? group.filter((g) => g !== id) : [...group, id] });
    },
    selectMany: (kind, ids) => {
      const [first, ...rest] = ids;
      set(first ? { selection: { kind, id: first }, group: rest } : { selection: null, group: [] });
    },
    setTool: (tool) => set({ tool }),
  }));
}

export const usePlanStore = createPlanStore(loadSavedPlan() ?? samplePlan());
