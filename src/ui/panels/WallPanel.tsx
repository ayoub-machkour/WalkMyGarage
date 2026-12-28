import { useState } from 'react';
import { wallLength } from '../../model/queries';
import { setWallLength } from '../../model/stretch';
import type { Id } from '../../model/types';
import { setAllWallsInner, setAllWallsSurface, setWallInner, setWallSurface, wallInner, wallSurface } from '../../model/surfaces';
import { deleteWall, updateWall } from '../../model/walls';
import { setWallsLocked } from '../../model/locks';
import { usePlanStore } from '../../store/planStore';
import { NumberField } from '../NumberField';
import { SurfacePicker } from '../SurfacePicker';
import { Section } from './Section';

export function WallPanel({ id }: { id: Id }) {
  const plan = usePlanStore((s) => s.plan);
  const apply = usePlanStore((s) => s.apply);
  const [fixed, setFixed] = useState<'a' | 'b'>('a');
  const wall = plan.walls[id];
  if (!wall) return null;
  return (
    <Section
      title="Wall"
      actions={
        <button className="link danger" disabled={wall.locked} onClick={() => apply((p) => deleteWall(p, id))}>
          Delete
        </button>
      }
    >
      <p className="muted hint">Shift-click a second wall to make them parallel, perpendicular or equal.</p>
      <label className="check">
        <input type="checkbox" checked={wall.locked === true} onChange={(e) => apply((p) => setWallsLocked(p, [id], e.target.checked))} />
        Fixed (never moves or changes)
      </label>
      <NumberField label="Length" value={wallLength(plan, wall)} min={0.1} disabled={wall.locked} onCommit={(v) => apply((p) => setWallLength(p, id, v, fixed))} />
      <div className="segmented" role="radiogroup" aria-label="Keep fixed">
        <span className="field-label">Keep fixed</span>
        <button className={fixed === 'a' ? 'on' : ''} onClick={() => setFixed('a')}>Start</button>
        <button className={fixed === 'b' ? 'on' : ''} onClick={() => setFixed('b')}>End</button>
      </div>
      <NumberField label="Thickness" value={wall.thickness} min={0.05} max={2} disabled={wall.locked} onCommit={(v) => apply((p) => updateWall(p, id, { thickness: v }))} />
      <NumberField label="Height" value={wall.height} min={0.3} max={20} disabled={wall.locked} onCommit={(v) => apply((p) => updateWall(p, id, { height: v }))} />
      <NumberField
        label="Above floor"
        value={wall.elevation ?? 0}
        min={0}
        max={20}
        disabled={wall.locked}
        onCommit={(v) => apply((p) => updateWall(p, id, { elevation: v }))}
      />
      <p className="muted hint">Height is the size of the wall itself. Above floor lifts the whole wall without changing that height, leaving an open passage under it, no door needed.</p>
      <div className="field-group-title">Finish, outside</div>
      <SurfacePicker
        value={wall.surface}
        fallback={plan.settings.wallSurface}
        defaultLabel="Same as all walls"
        onChange={(s) => apply((p) => setWallSurface(p, id, s))}
      />
      <div className="field-group-title">Finish, inside</div>
      <SurfacePicker
        value={wall.inner}
        fallback={wallSurface(plan, wall)}
        defaultLabel="Same as the outside"
        onChange={(s) => apply((p) => setWallInner(p, id, s))}
      />
      <p className="muted hint">For a wall with a room on both sides, the inside is the face on the right of the wall as drawn (from start to end).</p>
      <button className="btn" onClick={() => apply((p) => setAllWallsInner(p, wallInner(p, p.walls[id]!)))}>
        Use this finish on all inside walls
      </button>
      <button className="btn" onClick={() => apply((p) => setAllWallsSurface(p, wallSurface(p, p.walls[id]!)))}>
        Use this finish on all outside walls
      </button>
    </Section>
  );
}
