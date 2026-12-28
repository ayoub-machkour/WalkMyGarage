import { OPENING_SURFACES } from '../../model/defaults';
import { hingeAtEndFor, hingeOnRight, swingSide } from '../../geometry/doorSwing';
import { MIN_SIDE, resizeStubDoor, stubSizes } from '../../model/freeOpening';
import { deleteOpening, updateOpening } from '../../model/openings';
import { updateWall } from '../../model/walls';
import { setOpeningSurface } from '../../model/surfaces';
import type { Id, ShutterInfill } from '../../model/types';
import { usePlanStore } from '../../store/planStore';
import { NumberField } from '../NumberField';
import { SurfacePicker } from '../SurfacePicker';
import { Section } from './Section';

/** Which way a door opens: into the room or out, hinge hand, and how far it stands open in 3D. */
function DoorSwing({ id }: { id: Id }) {
  const plan = usePlanStore((s) => s.plan);
  const apply = usePlanStore((s) => s.apply);
  const o = plan.openings[id]!;
  const side = swingSide(plan, o);
  const right = hingeOnRight(plan, o);
  const set = (patch: Parameters<typeof updateOpening>[2]) => apply((p) => updateOpening(p, id, patch));
  const sides: [string, boolean][] = side
    ? [['Inside', side === 'inside' ? o.flip : !o.flip], ['Outside', side === 'outside' ? o.flip : !o.flip]]
    : [['Side A', false], ['Side B', true]];
  return (
    <>
      <div className="segmented" role="radiogroup" aria-label="Opens">
        <span className="field-label">Opens</span>
        {sides.map(([label, flip]) => (
          <button key={label} role="radio" aria-checked={o.flip === flip} className={o.flip === flip ? 'on' : ''} onClick={() => set({ flip })}>
            {label}
          </button>
        ))}
      </div>
      <div className="segmented" role="radiogroup" aria-label="Hinge">
        <span className="field-label">Hinge</span>
        {([['Left', false], ['Right', true]] as const).map(([label, onRight]) => (
          <button
            key={label}
            role="radio"
            aria-checked={right === onRight}
            className={right === onRight ? 'on' : ''}
            onClick={() => set({ hingeAtEnd: hingeAtEndFor(plan, o, onRight) })}
          >
            {label}
          </button>
        ))}
      </div>
      <p className="muted hint">Hinge side as seen from where the door opens to.</p>
      <NumberField label="Open angle" unit="°" digits={0} min={0} max={180} value={o.openAngle} onCommit={(openAngle) => set({ openAngle })} />
    </>
  );
}

export function OpeningPanel({ id }: { id: Id }) {
  const plan = usePlanStore((s) => s.plan);
  const apply = usePlanStore((s) => s.apply);
  const o = plan.openings[id];
  if (!o) return null;
  const wall = plan.walls[o.wallId];
  const stub = stubSizes(plan, id);
  const set = (patch: Parameters<typeof updateOpening>[2]) => apply((p) => updateOpening(p, id, patch));
  return (
    <Section
      title={{ door: 'Door', window: 'Window', shutter: 'Garage door' }[o.kind]}
      actions={<button className="link danger" onClick={() => apply((p) => deleteOpening(p, id))}>Delete</button>}
    >
      <NumberField
        label="Width"
        value={o.width}
        min={0.2}
        onCommit={(width) => (stub ? apply((p) => resizeStubDoor(p, id, { width })) : set({ width }))}
      />
      <NumberField label="Height" value={o.height} min={0.2} onCommit={(height) => set({ height })} />
      {o.kind === 'window' && <NumberField label="Sill" value={o.sill} min={0} onCommit={(sill) => set({ sill })} />}
      {stub ? (
        <>
          <NumberField label="Wall at left" value={stub.left} min={MIN_SIDE} onCommit={(left) => apply((p) => resizeStubDoor(p, id, { left }))} />
          <NumberField label="Wall at right" value={stub.right} min={MIN_SIDE} onCommit={(right) => apply((p) => resizeStubDoor(p, id, { right }))} />
        </>
      ) : (
        <NumberField label="From start" value={o.offset - o.width / 2} min={0} onCommit={(v) => set({ offset: v + o.width / 2 })} />
      )}
      {stub && wall && (
        <label className="check">
          <input type="checkbox" checked={wall.stubShown !== true} onChange={(e) => apply((p) => ({ ...p, walls: { ...p.walls, [wall.id]: { ...wall, stubShown: e.target.checked ? undefined : true } } }))} />
          Hide the wall around the door (only the door shows)
        </label>
      )}
      {wall && (
        <NumberField
          label="Depth"
          value={wall.thickness}
          min={0.02}
          max={2}
          disabled={wall.locked}
          onCommit={(thickness) => apply((p) => updateWall(p, wall.id, { thickness }))}
        />
      )}
      {o.kind === 'door' && <DoorSwing id={id} />}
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
          <label className="check">
            <input type="checkbox" checked={o.rollerBox !== false} onChange={(e) => set({ rollerBox: e.target.checked })} />
            Roller box (the head above the door)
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
