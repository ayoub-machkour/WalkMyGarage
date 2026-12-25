import type { CorniceSettings, Plan, PlanSettings } from './types';

export function updateSettings(plan: Plan, patch: Partial<Omit<PlanSettings, 'cornice'>>): Plan {
  return { ...plan, settings: { ...plan.settings, ...patch } };
}

export function updateCornice(plan: Plan, patch: Partial<CorniceSettings>): Plan {
  return { ...plan, settings: { ...plan.settings, cornice: { ...plan.settings.cornice, ...patch } } };
}

export function renameRoom(plan: Plan, key: string, name: string): Plan {
  const trimmed = name.trim();
  const { [key]: _old, ...rest } = plan.roomNames;
  return { ...plan, roomNames: trimmed ? { ...rest, [key]: trimmed } : rest };
}

export function renamePlan(plan: Plan, name: string): Plan {
  return { ...plan, name: name.trim() || plan.name };
}
