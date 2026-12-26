import { lockedWallIds, setWallsLocked } from '../model/locks';
import { angleBetween, applyRelation, RELATIONS, type Relation } from '../model/relations';
import { usePlanStore } from '../store/planStore';
import { useEditorStore } from './editorStore';
import { toScreen } from './viewport';

/** Pop-up that appears when exactly two walls are selected: relations like in SolidWorks. */
export function RelationPopup({ first, second }: { first: string; second: string }) {
  const plan = usePlanStore((s) => s.plan);
  const apply = usePlanStore((s) => s.apply);
  const vp = useEditorStore((s) => s.viewport);
  const patch = useEditorStore((s) => s.patch);
  const a = plan.walls[first];
  const b = plan.walls[second];
  if (!a || !b) return null;

  const mid = toScreen(vp, {
    x: (plan.nodes[b.a]!.x + plan.nodes[b.b]!.x) / 2,
    y: (plan.nodes[b.a]!.y + plan.nodes[b.b]!.y) / 2,
  });
  const fixed = new Set(lockedWallIds(plan));
  const bothFixed = fixed.has(first) && fixed.has(second);

  const run = (relation: Relation) => {
    const result = applyRelation(plan, relation, first, second);
    if (result.changed) apply(() => result.plan);
    patch({ notice: result.message });
  };

  return (
    <div className="relation-popup" role="dialog" aria-label="Wall relations" style={{ left: mid.x + 16, top: mid.y + 16 }}>
      <div className="relation-title">Relations</div>
      <div className="relation-angle" role="status">
        Angle between walls: {angleBetween(plan, first, second).toFixed(1)}°
      </div>
      <div className="relation-buttons">
        {RELATIONS.map((r) => (
          <button key={r.id} className="btn" title={r.hint} onClick={() => run(r.id)}>
            {r.label}
          </button>
        ))}
      </div>
      <button className="btn" onClick={() => apply((p) => setWallsLocked(p, [first, second], !bothFixed))}>
        {bothFixed ? 'Unfix both walls' : 'Fix both walls'}
      </button>
      <p className="muted hint">The second wall you picked is changed to fit the first. Fixed walls never move.</p>
    </div>
  );
}
