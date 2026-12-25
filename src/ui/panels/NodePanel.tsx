import { wallsAtNode } from '../../model/queries';
import type { Id } from '../../model/types';
import { moveNode } from '../../model/walls';
import { usePlanStore } from '../../store/planStore';
import { NumberField } from '../NumberField';
import { Section } from './Section';

export function NodePanel({ id }: { id: Id }) {
  const plan = usePlanStore((s) => s.plan);
  const apply = usePlanStore((s) => s.apply);
  const node = plan.nodes[id];
  if (!node) return null;
  return (
    <Section title="Corner">
      <NumberField label="X" value={node.x} onCommit={(x) => apply((p) => moveNode(p, id, { x, y: node.y }))} />
      <NumberField label="Y" value={node.y} onCommit={(y) => apply((p) => moveNode(p, id, { x: node.x, y }))} />
      <p className="muted">{wallsAtNode(plan, id).length} connected wall(s)</p>
    </Section>
  );
}
