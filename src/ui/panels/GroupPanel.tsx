import { deleteItem, rotateItem, updateItem } from '../../model/items';
import { ITEM_PAINT } from '../../model/defaults';
import type { Surface } from '../../model/materials';
import { setItemSurface, setWallSurface } from '../../model/surfaces';
import type { Id, Plan } from '../../model/types';
import { deleteWall, updateWall } from '../../model/walls';
import { setWallsLocked } from '../../model/locks';
import { usePlanStore } from '../../store/planStore';
import { duplicateSelection } from '../../store/selectionActions';
import { NumberField } from '../NumberField';
import { SurfacePicker } from '../SurfacePicker';
import { Section } from './Section';

/** Apply one edit to every id in turn, as a single undo step. */
const each = (ids: readonly Id[], edit: (plan: Plan, id: Id) => Plan) => (plan: Plan) => ids.reduce(edit, plan);

/** Several walls picked with Shift-click: change their size and finish together. */
export function WallGroupPanel({ ids }: { ids: readonly Id[] }) {
  const plan = usePlanStore((s) => s.plan);
  const apply = usePlanStore((s) => s.apply);
  const first = plan.walls[ids[0]!];
  if (!first) return null;
  return (
    <Section
      title={`${ids.length} walls selected`}
      actions={<button className="link danger" onClick={() => apply(each(ids, deleteWall))}>Delete all</button>}
    >
      <p className="muted hint">Shift-click a wall to add or remove it. Changes apply to every selected wall.</p>
      <NumberField label="Thickness" value={first.thickness} min={0.05} max={2} onCommit={(v) => apply(each(ids, (p, id) => updateWall(p, id, { thickness: v })))} />
      <NumberField label="Height" value={first.height} min={0.3} max={20} onCommit={(v) => apply(each(ids, (p, id) => updateWall(p, id, { height: v })))} />
      <NumberField
        label="Above floor"
        value={first.elevation ?? 0}
        min={0}
        max={20}
        onCommit={(v) => apply(each(ids, (p, id) => updateWall(p, id, { elevation: v })))}
      />
      <label className="check">
        <input
          type="checkbox"
          checked={ids.every((id) => plan.walls[id]?.locked)}
          onChange={(e) => apply((p) => setWallsLocked(p, ids, e.target.checked))}
        />
        Fixed (never move or change)
      </label>
      <div className="field-group-title">Finish</div>
      <SurfacePicker
        value={first.surface}
        fallback={plan.settings.wallSurface}
        defaultLabel="Same as all walls"
        onChange={(s: Surface | null) => apply(each(ids, (p, id) => setWallSurface(p, id, s)))}
      />
    </Section>
  );
}

/** Several objects picked with Shift-click: finish, rotation, lock and delete together. */
export function ItemGroupPanel({ ids }: { ids: readonly Id[] }) {
  const plan = usePlanStore((s) => s.plan);
  const apply = usePlanStore((s) => s.apply);
  const items = ids.map((id) => plan.items[id]).filter((i) => i !== undefined);
  const first = items[0];
  if (!first) return null;
  const allLocked = items.every((i) => i.locked);
  return (
    <Section
      title={`${items.length} objects selected`}
      actions={<button className="link danger" onClick={() => apply(each(ids, deleteItem))}>Delete all</button>}
    >
      <p className="muted hint">Drag any of them to move them all. Shift-click to add or remove one, Shift-drag a rectangle to pick many, Ctrl+A for all, Ctrl+D to duplicate, Ctrl+C then Ctrl+V to copy and paste.</p>
      <div className="row buttons">
        <button className="btn" onClick={() => apply(each(ids, (p, id) => rotateItem(p, id, -Math.PI / 2)))}>⟲ 90° each</button>
        <button className="btn" onClick={() => apply(each(ids, (p, id) => rotateItem(p, id, Math.PI / 2)))}>⟳ 90° each</button>
        <button className="btn" onClick={duplicateSelection}>Duplicate all</button>
      </div>
      <label className="check">
        <input type="checkbox" checked={allLocked} onChange={(e) => apply(each(ids, (p, id) => updateItem(p, id, { locked: e.target.checked })))} />
        Locked (cannot be dragged)
      </label>
      <div className="field-group-title">Finish</div>
      <SurfacePicker
        value={first.surface}
        fallback={ITEM_PAINT}
        defaultLabel="Model's own materials"
        onChange={(s) => apply(each(ids, (p, id) => setItemSurface(p, id, s)))}
      />
    </Section>
  );
}
