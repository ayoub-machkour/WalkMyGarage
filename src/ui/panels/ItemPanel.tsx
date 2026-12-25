import { useEffect } from 'react';
import { catalogEntry } from '../../catalog/catalog';
import { useEditorStore } from '../../editor2d/editorStore';
import { itemClearances, setClearance, type Side } from '../../geometry/clearance';
import { ITEM_PAINT } from '../../model/defaults';
import { deleteItem, duplicateItem, rotateItem, updateItem, type ItemPatch } from '../../model/items';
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
      <NumberField label="Width" value={item.width} min={0.02} onCommit={(width) => set({ width })} />
      <NumberField label="Depth" value={item.depth} min={0.02} onCommit={(depth) => set({ depth })} />
      <NumberField
        label={item.type === 'block' ? 'Height (extrude)' : 'Height'}
        value={item.height}
        min={0.01}
        autoFocus={extrude === id}
        onCommit={(height) => set({ height })}
      />
      <NumberField label="Above floor" value={item.elevation} min={0} onCommit={(elevation) => set({ elevation })} />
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
