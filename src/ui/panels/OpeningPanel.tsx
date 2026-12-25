import { deleteOpening, updateOpening } from '../../model/openings';
import type { Id } from '../../model/types';
import { usePlanStore } from '../../store/planStore';
import { NumberField } from '../NumberField';
import { Section } from './Section';

export function OpeningPanel({ id }: { id: Id }) {
  const plan = usePlanStore((s) => s.plan);
  const apply = usePlanStore((s) => s.apply);
  const o = plan.openings[id];
  if (!o) return null;
  const set = (patch: Parameters<typeof updateOpening>[2]) => apply((p) => updateOpening(p, id, patch));
  return (
    <Section
      title={o.kind === 'door' ? 'Door' : 'Window'}
      actions={<button className="link danger" onClick={() => apply((p) => deleteOpening(p, id))}>Delete</button>}
    >
      <NumberField label="Width" value={o.width} min={0.2} onCommit={(width) => set({ width })} />
      <NumberField label="Height" value={o.height} min={0.2} onCommit={(height) => set({ height })} />
      {o.kind === 'window' && <NumberField label="Sill" value={o.sill} min={0} onCommit={(sill) => set({ sill })} />}
      <NumberField label="From start" value={o.offset - o.width / 2} min={0} onCommit={(v) => set({ offset: v + o.width / 2 })} />
      {o.kind === 'door' && (
        <label className="check">
          <input type="checkbox" checked={o.flip} onChange={(e) => set({ flip: e.target.checked })} />
          Swing to the other side
        </label>
      )}
    </Section>
  );
}
