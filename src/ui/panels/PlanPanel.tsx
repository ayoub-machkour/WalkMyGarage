import type { CorniceProfile } from '../../model/types';
import { FLOOR_FINISHES, type FloorFinish } from '../../model/finishes';
import { updateBase } from '../../model/base';
import { updateCornice, updateSettings } from '../../model/settings';
import { updateUpper } from '../../model/upper';
import { usePlanStore } from '../../store/planStore';
import { useViewStore } from '../../view3d/viewStore';
import { NumberField } from '../NumberField';
import { SurfacePicker } from '../SurfacePicker';
import { loadTemplate, TEMPLATES } from '../templates';
import { Section } from './Section';

const PROFILES: { value: CorniceProfile; label: string }[] = [
  { value: 'ogee', label: 'Ogee (classic S)' },
  { value: 'cove', label: 'Cove (concave)' },
  { value: 'step', label: 'Stepped' },
  { value: 'flat', label: 'Flat band' },
];

export function PlanPanel() {
  const settings = usePlanStore((s) => s.plan.settings);
  const apply = usePlanStore((s) => s.apply);
  const select = usePlanStore((s) => s.select);
  const c = settings.cornice;
  const base = settings.base;
  const upper = settings.upper;
  const cutaway = useViewStore((s) => s.cutaway);
  return (
    <>
      <Section title="Templates">
        {TEMPLATES.map((t) => (
          <button
            key={t.id}
            className="choice"
            onClick={() => window.confirm(`Replace the current plan with "${t.name}"? Undo brings it back.`) && loadTemplate(t.id)}
          >
            <strong>{t.name}</strong>
            <span>{t.description}</span>
          </button>
        ))}
      </Section>
      <Section title="New walls">
        <NumberField label="Thickness" value={settings.defaultWallThickness} min={0.05} max={2} onCommit={(v) => apply((p) => updateSettings(p, { defaultWallThickness: v }))} />
        <NumberField label="Height" value={settings.defaultWallHeight} min={0.3} max={20} onCommit={(v) => apply((p) => updateSettings(p, { defaultWallHeight: v }))} />
        <NumberField label="Grid" value={settings.gridSize} min={0.01} max={1} onCommit={(v) => apply((p) => updateSettings(p, { gridSize: v }))} />
      </Section>
      <Section title="Finishes">
        <div className="field-group-title">All walls</div>
        <SurfacePicker
          value={settings.wallSurface}
          fallback={settings.wallSurface}
          onChange={(s) => s && apply((p) => updateSettings(p, { wallSurface: s }))}
        />
        <label className="field">
          <span className="field-label">Default floor</span>
          <select value={settings.defaultFloor} onChange={(e) => apply((p) => updateSettings(p, { defaultFloor: e.target.value as FloorFinish }))}>
            {FLOOR_FINISHES.map((f) => (
              <option key={f.id} value={f.id}>{f.label}</option>
            ))}
          </select>
        </label>
      </Section>
      <Section title="Building base (ground slab)">
        <label className="check">
          <input type="checkbox" checked={!!base?.on} onChange={(e) => apply((p) => updateBase(p, { on: e.target.checked }))} />
          Stand the building on a slab
        </label>
        {base?.on && (
          <>
            <NumberField label="Thickness" value={base.thickness} min={0.02} max={5} onCommit={(v) => apply((p) => updateBase(p, { thickness: v }))} />
            <NumberField label="Extra left" value={base.left} min={0} max={50} onCommit={(v) => apply((p) => updateBase(p, { left: v }))} />
            <NumberField label="Extra right" value={base.right} min={0} max={50} onCommit={(v) => apply((p) => updateBase(p, { right: v }))} />
            <NumberField label="Extra top" value={base.top} min={0} max={50} onCommit={(v) => apply((p) => updateBase(p, { top: v }))} />
            <NumberField label="Extra bottom" value={base.bottom} min={0} max={50} onCommit={(v) => apply((p) => updateBase(p, { bottom: v }))} />
            <label className="field">
              <span className="field-label">Colour</span>
              <input type="color" value={base.color} onChange={(e) => apply((p) => updateBase(p, { color: e.target.value }))} />
            </label>
            <p className="muted hint">The slab starts at the outer faces of the walls and extends by the amounts above. Its top is the floor level.</p>
          </>
        )}
      </Section>
      <Section title="Upper floors (the real building)">
        <label className="check">
          <input
            type="checkbox"
            checked={!!upper?.on}
            onChange={(e) => {
              apply((p) => updateUpper(p, { on: e.target.checked }));
              // The cutaway view saws the building off at 1.2 m: leave it, or the new floors would stay hidden.
              if (e.target.checked && useViewStore.getState().cutaway) useViewStore.getState().toggleCutaway();
            }}
          />
          Build the residential floors above the garage
        </label>
        {upper?.on && (
          <>
            <NumberField label="Floors" unit="" digits={0} value={upper.floors} min={1} max={8} onCommit={(v) => apply((p) => updateUpper(p, { floors: v }))} />
            <NumberField label="Floor height" value={upper.floorHeight} min={2.4} max={5} onCommit={(v) => apply((p) => updateUpper(p, { floorHeight: v }))} />
            <NumberField label="Front: overhang past the garage" value={upper.overhang} min={0} max={2} onCommit={(v) => apply((p) => updateUpper(p, { overhang: v }))} />
            <NumberField label="Front: step between bays" value={upper.protrusion} min={0} max={1.5} onCommit={(v) => apply((p) => updateUpper(p, { protrusion: v }))} />
            <label className="check">
              <input type="checkbox" checked={upper.foot} onChange={(e) => apply((p) => updateUpper(p, { foot: e.target.checked }))} />
              Dark plinth and weathered band at the foot of the left walls
            </label>
            <NumberField label="Space above the top windows" value={upper.topSpace} min={0} max={4} onCommit={(v) => apply((p) => updateUpper(p, { topSpace: v }))} />
            <div className="segmented" role="group" aria-label="Window sizes">
              <span className="field-label">Window sizes</span>
              {(['big', 'shutter', 'side', 'stair'] as const).map((k) => (
                <button key={k} onClick={() => select({ kind: 'facade', id: k })}>
                  {{ big: 'Big', shutter: 'Shutter', side: 'Side', stair: 'Stairs' }[k]}
                </button>
              ))}
            </div>
            <p className="muted hint">You can also click a window in the 3D view to change its size.</p>
            <label className="field">
              <span className="field-label">Stucco colour</span>
              <input type="color" value={upper.color} onChange={(e) => apply((p) => updateUpper(p, { color: e.target.value }))} />
            </label>
            {cutaway && <p className="muted hint">Hidden while the Cutaway view is on: switch Cutaway off in the 3D view to see them.</p>}
            <p className="muted hint">
              Three bays on the street side (the wall with the garage doors) stepping forward like stairs, the left one furthest, windows with sliding frames and iron bars, a shuttered window in the middle bay, a slotted parapet joined across the steps,
              16 shuttered windows on the left side and none on the right.
            </p>
          </>
        )}
      </Section>
      <Section title="Roof & cornice">
        <label className="check">
          <input type="checkbox" checked={settings.showRoof} onChange={(e) => apply((p) => updateSettings(p, { showRoof: e.target.checked }))} />
          Show roof slab
        </label>
        <label className="check">
          <input type="checkbox" checked={c.exterior} onChange={(e) => apply((p) => updateCornice(p, { exterior: e.target.checked }))} />
          Exterior cornice
        </label>
        <label className="check">
          <input type="checkbox" checked={c.interior} onChange={(e) => apply((p) => updateCornice(p, { interior: e.target.checked }))} />
          Interior crown molding
        </label>
        <label className="field">
          <span className="field-label">Profile</span>
          <select value={c.profile} onChange={(e) => apply((p) => updateCornice(p, { profile: e.target.value as CorniceProfile }))}>
            {PROFILES.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
        </label>
        <NumberField label="Height" value={c.height} min={0.05} max={2} onCommit={(v) => apply((p) => updateCornice(p, { height: v }))} />
        <NumberField label="Projection" value={c.projection} min={0.02} max={1.5} onCommit={(v) => apply((p) => updateCornice(p, { projection: v }))} />
        <label className="field">
          <span className="field-label">Colour</span>
          <input type="color" value={c.color} onChange={(e) => apply((p) => updateCornice(p, { color: e.target.value }))} />
        </label>
      </Section>
    </>
  );
}
