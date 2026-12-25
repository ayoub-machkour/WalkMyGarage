import { OPENING_SURFACES } from '../../model/defaults';
import { deleteOpening, updateOpening } from '../../model/openings';
import { setOpeningSurface } from '../../model/surfaces';
import type { Id, ShutterInfill } from '../../model/types';
import { usePlanStore } from '../../store/planStore';
import { NumberField } from '../NumberField';
import { SurfacePicker } from '../SurfacePicker';
import { Section } from './Section';

export function OpeningPanel({ id }: { id: Id }) {
  const plan = usePlanStore((s) => s.plan);
  const apply = usePlanStore((s) => s.apply);
  const o = plan.openings[id];
  if (!o) return null;
  const set = (patch: Parameters<typeof updateOpening>[2]) => apply((p) => updateOpening(p, id, patch));
  return (
    <Section
      title={{ door: 'Door', window: 'Window', shutter: 'Garage door' }[o.kind]}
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
      {o.kind === 'shutter' && (
        <>
          <label className="check">
            <input type="checkbox" checked={o.closed} onChange={(e) => set({ closed: e.target.checked })} />
            Closed (rolled down)
          </label>
          <label className="check">
            <input type="checkbox" checked={o.flip} onChange={(e) => set({ flip: e.target.checked })} />
            Mount on the other face
          </label>
          <label className="field">
            <span className="field-label">Behind it</span>
            <select value={o.infill} onChange={(e) => set({ infill: e.target.value as ShutterInfill })}>
              <option value="none">Open bay</option>
              <option value="glass">Fixed glass</option>
              <option value="door">Glass entrance door</option>
            </select>
          </label>
        </>
      )}
      <div className="field-group-title">{{ door: 'Door leaf', window: 'Window frame', shutter: 'Shutter curtain' }[o.kind]}</div>
      <SurfacePicker
        value={o.surface}
        fallback={OPENING_SURFACES[o.kind]}
        defaultLabel="Standard"
        onChange={(s) => apply((p) => setOpeningSurface(p, id, s))}
      />
    </Section>
  );
}
