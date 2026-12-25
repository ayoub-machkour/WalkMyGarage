import { useRef } from 'react';
import { useEditorStore } from '../../editor2d/editorStore';
import { DEFAULT_UNDERLAY_SCALE, setUnderlay, updateUnderlay } from '../../model/underlay';
import { usePlanStore } from '../../store/planStore';
import { imageSize, readFileAsDataUrl } from '../fileIO';
import { NumberField } from '../NumberField';
import { Section } from './Section';

export function UnderlayPanel() {
  const underlay = usePlanStore((s) => s.plan.underlay);
  const apply = usePlanStore((s) => s.apply);
  const setTool = usePlanStore((s) => s.setTool);
  const input = useRef<HTMLInputElement>(null);

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    const src = await readFileAsDataUrl(file);
    const { width, height } = await imageSize(src);
    apply((p) => setUnderlay(p, { src, widthPx: width, heightPx: height, x: 0, y: 0, scale: DEFAULT_UNDERLAY_SCALE, opacity: 0.5, visible: true }));
    useEditorStore.getState().patch({ fitNonce: useEditorStore.getState().fitNonce + 1 });
  };

  return (
    <Section title="Plan underlay">
      <input ref={input} type="file" accept="image/*" hidden onChange={(e) => onFile(e.target.files?.[0])} />
      {!underlay ? (
        <>
          <p className="muted">Load a scan or photo of your plan to trace walls at the right size.</p>
          <button className="btn" onClick={() => input.current?.click()}>Load image…</button>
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
