import { setUnderlay, updateUnderlay } from '../../model/underlay';
import { usePlanStore } from '../../store/planStore';
import { pickUnderlayImage } from '../underlayImport';
import { NumberField } from '../NumberField';
import { Section } from './Section';

export function UnderlayPanel() {
  const underlay = usePlanStore((s) => s.plan.underlay);
  const apply = usePlanStore((s) => s.apply);
  const setTool = usePlanStore((s) => s.setTool);

  return (
    <Section title="Plan underlay">
      {!underlay ? (
        <>
          <p className="muted">Load a scan or photo of your plan to trace walls at the right size.</p>
          <button className="btn" onClick={pickUnderlayImage}>Load image…</button>
        </>
      ) : (
        <>
          <label className="field">
            <span className="field-label">Opacity</span>
            <input type="range" min={0.05} max={1} step={0.05} value={underlay.opacity} onChange={(e) => apply((p) => updateUnderlay(p, { opacity: Number(e.target.value) }))} />
          </label>
          <label className="check">
            <input type="checkbox" checked={underlay.visible} onChange={(e) => apply((p) => updateUnderlay(p, { visible: e.target.checked }))} />
            Visible
          </label>
          <NumberField label="Offset X" value={underlay.x} onCommit={(x) => apply((p) => updateUnderlay(p, { x }))} />
          <NumberField label="Offset Y" value={underlay.y} onCommit={(y) => apply((p) => updateUnderlay(p, { y }))} />
          <NumberField label="Scale" unit="m/px" digits={5} value={underlay.scale} min={0.00001} onCommit={(scale) => apply((p) => updateUnderlay(p, { scale }))} />
          <div className="row">
            <button className="btn" onClick={() => setTool('calibrate')}>Calibrate scale</button>
            <button className="link danger" onClick={() => apply((p) => setUnderlay(p, null))}>Remove</button>
          </div>
        </>
      )}
    </Section>
  );
}
