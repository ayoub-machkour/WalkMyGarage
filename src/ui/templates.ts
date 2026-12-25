import { useEditorStore } from '../editor2d/editorStore';
import { garagePlan } from '../model/presets/garage';
import { samplePlan } from '../model/samples';
import type { Plan } from '../model/types';
import { usePlanStore } from '../store/planStore';

export const TEMPLATES: { id: string; name: string; description: string; build: () => Plan }[] = [
  { id: 'garage', name: 'Garage RN105', description: '9.02 × 25.55 m, 21 columns, staircase, 3 shutter bays', build: garagePlan },
  { id: 'starter', name: 'Two rooms', description: 'Small 9 × 7 m starter plan', build: samplePlan },
];

/** Replace the plan with a template (undo brings the previous plan back) and frame it. */
export function loadTemplate(id: string) {
  const template = TEMPLATES.find((t) => t.id === id);
  if (!template) return;
  const store = usePlanStore.getState();
  store.load(template.build());
  store.setTool('select');
  const editor = useEditorStore.getState();
  editor.patch({ fitNonce: editor.fitNonce + 1 });
}
