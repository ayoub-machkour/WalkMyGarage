import type { CorniceProfile } from '../../model/types';
import { FLOOR_FINISHES, type FloorFinish } from '../../model/finishes';
import { updateCornice, updateSettings } from '../../model/settings';
import { usePlanStore } from '../../store/planStore';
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
  const c = settings.cornice;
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
