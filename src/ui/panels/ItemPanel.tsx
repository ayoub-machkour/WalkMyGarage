import { useEffect } from 'react';
import { catalogEntry } from '../../catalog/catalog';
import { useEditorStore } from '../../editor2d/editorStore';
import { itemClearances, setClearance, type Side } from '../../geometry/clearance';
import { isCuttable } from '../../model/cuts';
import { CutControl } from './CutControl';
import { CROP_SIDES, cropOf, hasCrop, resetCrop, setCrop } from '../../model/crop';
import { ITEM_PAINT } from '../../model/defaults';
import { deleteItem, duplicateItem, resizeItem, rotateItem, updateItem, type Grow, type ItemPatch } from '../../model/items';
import { MAX_STEPS, MIN_STEPS, setRiser, setStepCount, setTread, stepCount, stepSize } from '../../model/stairs';
import { setItemSurface } from '../../model/surfaces';
import type { Id } from '../../model/types';
import { usePlanStore } from '../../store/planStore';
import { NumberField } from '../NumberField';
import { SurfacePicker } from '../SurfacePicker';
import { Section } from './Section';

const SIDE_LABEL: Record<Side, string> = { left: 'To left wall', right: 'To right wall', up: 'To top wall', down: 'To bottom wall' };

const toDeg = (rad: number) => (rad * 180) / Math.PI;
const toRad = (deg: number) => (deg * Math.PI) / 180;

/** Full control over one placed object: position, rotation, size, lock, copy, delete. */
export function ItemPanel({ id }: { id: Id }) {
  const plan = usePlanStore((s) => s.plan);
  const apply = usePlanStore((s) => s.apply);
  const select = usePlanStore((s) => s.select);
  const extrude = useEditorStore((s) => s.extrudeItem);
  const anchor = useEditorStore((s) => s.anchor);
  // The height field has focused itself (child effects run first); later visits leave focus alone.
  useEffect(() => {
    if (extrude) useEditorStore.getState().patch({ extrudeItem: null });
  }, [extrude]);
  const item = plan.items[id];
  if (!item) return null;
  const clearances = itemClearances(plan, item);
  const set = (patch: ItemPatch) => apply((p) => updateItem(p, id, patch));
  const duplicate = () => {
    const before = new Set(Object.keys(plan.items));
    apply((p) => duplicateItem(p, id));
    const copy = Object.keys(usePlanStore.getState().plan.items).find((k) => !before.has(k));
    if (copy) select({ kind: 'item', id: copy });
  };
  return (
    <Section
      title={catalogEntry(item.type)?.name ?? item.type}
      actions={<button className="link danger" onClick={() => apply((p) => deleteItem(p, id))}>Delete</button>}
    >
      <div className="row buttons">
        <button className="btn" onClick={() => apply((p) => rotateItem(p, id, -Math.PI / 2))} title="Rotate 90° left (Q = 15°)">⟲ 90°</button>
        <button className="btn" onClick={() => apply((p) => rotateItem(p, id, Math.PI / 2))} title="Rotate 90° right (E = 15°)">⟳ 90°</button>
        <button className="btn" onClick={duplicate} title="Duplicate (Ctrl+D)">Duplicate</button>
      </div>
      <NumberField label="X" value={item.x} onCommit={(x) => set({ x })} />
      <NumberField label="Y" value={item.y} onCommit={(y) => set({ y })} />
      {clearances.length > 0 && <div className="field-group-title">Distance to walls (as seen in 2D)</div>}
      {clearances.map((c) => (
        <NumberField
          key={c.side}
          label={SIDE_LABEL[c.side]}
          value={c.distance}
          min={0}
          onCommit={(v) => apply((p) => setClearance(p, id, c.side, v))}
        />
      ))}
      <NumberField label="Rotation" unit="°" digits={0} value={toDeg(item.rotation)} onCommit={(v) => set({ rotation: toRad(((v % 360) + 360) % 360) })} />
      <div className="field-group-title">Size</div>
      <p className="muted size-note">
        Width runs left to right, depth front to back, as drawn in 2D (the sizes show on the plan: double-click one to type it). Pick which side grows before you type a size.
      </p>
      <GrowPicker axis="width" labels={['Left', 'Both', 'Right']} />
      <NumberField label="Width" value={item.width} min={0.02} onCommit={(width) => apply((p) => resizeItem(p, id, { width }, anchor))} />
      <GrowPicker axis="depth" labels={['Back', 'Both', 'Front']} />
      <NumberField label="Depth" value={item.depth} min={0.02} onCommit={(depth) => apply((p) => resizeItem(p, id, { depth }, anchor))} />
      <GrowPicker axis="height" labels={['Down', 'Both', 'Up']} />
      <NumberField
        label={item.type === 'block' ? 'Height (extrude)' : 'Height'}
        value={item.height}
        min={0.01}
        autoFocus={extrude === id}
        onCommit={(height) => apply((p) => resizeItem(p, id, { height }, anchor))}
      />
      <NumberField label="Above floor" value={item.elevation} min={0} onCommit={(elevation) => set({ elevation })} />
      {item.type === 'stairs' && <StairsControls id={id} />}
      {isCuttable(item.type) && <CutControl id={id} />}
      <div className="field-group-title">Crop</div>
      <p className="muted size-note">Cut away a part you do not want. Double-click the object on the plan to drag its edges, or type the amounts.</p>
      {CROP_SIDES.map((side) => (
        <NumberField
          key={side}
          label={`Crop ${side}`}
          value={cropOf(item)[side]}
          min={0}
          onCommit={(v) => apply((p) => setCrop(p, id, { [side]: v }))}
        />
      ))}
      <div className="row buttons">
        <button className="btn" onClick={() => useEditorStore.getState().patch({ cropItem: id })}>Crop with handles</button>
        <button className="btn" disabled={!hasCrop(item)} onClick={() => apply((p) => resetCrop(p, id))}>Reset crop</button>
      </div>
      <label className="check">
        <input type="checkbox" checked={item.locked} onChange={(e) => set({ locked: e.target.checked })} />
        Locked (cannot be dragged)
      </label>
      <div className="field-group-title">Finish</div>
      <SurfacePicker
        value={item.surface}
        fallback={ITEM_PAINT}
        defaultLabel="Model's own materials"
        onChange={(s) => apply((p) => setItemSurface(p, id, s))}
      />
    </Section>
  );
}

const GROW: Grow[] = ['start', 'both', 'end'];

/** Choose which side of the object stays put when this size changes: one side, or both. */
function GrowPicker({ axis, labels }: { axis: 'width' | 'depth' | 'height'; labels: [string, string, string] }) {
  const anchor = useEditorStore((s) => s.anchor);
  const patch = useEditorStore((s) => s.patch);
  const name = axis[0]!.toUpperCase() + axis.slice(1);
  return (
    <div className="segmented grow-picker" role="radiogroup" aria-label={`${name} grows`}>
      <span className="field-label">{name} grows</span>
      {GROW.map((g, i) => (
        <button key={g} className={anchor[axis] === g ? 'on' : ''} onClick={() => patch({ anchor: { ...anchor, [axis]: g } })}>
          {labels[i]}
        </button>
      ))}
    </div>
  );
}

/** Steps of a staircase: add or remove them one at a time, or set each step's height and depth. */
function StairsControls({ id }: { id: Id }) {
  const item = usePlanStore((s) => s.plan.items[id]);
  const apply = usePlanStore((s) => s.apply);
  if (!item) return null;
  const n = stepCount(item);
  const { riser, tread } = stepSize(item);
  return (
    <>
      <div className="field-group-title">Steps</div>
      <div className="row buttons">
        <button className="btn" disabled={n <= MIN_STEPS} onClick={() => apply((p) => setStepCount(p, id, n - 1))} title="Remove one step">
          − Step
        </button>
        <span className="step-count" role="status" aria-label="Number of steps">
          {n} steps
        </span>
        <button className="btn" disabled={n >= MAX_STEPS} onClick={() => apply((p) => setStepCount(p, id, n + 1))} title="Add one step">
          + Step
        </button>
      </div>
      <NumberField label="Number of steps" unit="" digits={0} min={MIN_STEPS} max={MAX_STEPS} value={n} onCommit={(v) => apply((p) => setStepCount(p, id, v))} />
      <NumberField label="Step height" value={riser} min={0.01} onCommit={(v) => apply((p) => setRiser(p, id, v))} />
      <NumberField label="Step depth" value={tread} min={0.05} onCommit={(v) => apply((p) => setTread(p, id, v))} />
      <p className="muted size-note">Adding a step makes the staircase one step taller and longer. Height and Depth above are the totals.</p>
    </>
  );
}
