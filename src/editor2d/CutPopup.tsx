import { canOfferCut, setCut } from '../model/cuts';
import { usePlanStore } from '../store/planStore';
import { useEditorStore } from './editorStore';
import { toScreen } from './viewport';

/**
 * Asks, when a sink sits in a block, whether to cut the exact spot it needs out of the
 * block (like an extrude cut), so a counter can be designed around its sink.
 */
export function CutPopup({ id }: { id: string }) {
  const plan = usePlanStore((s) => s.plan);
  const apply = usePlanStore((s) => s.apply);
  const vp = useEditorStore((s) => s.viewport);
  const declined = useEditorStore((s) => s.cutDeclined);
  const patch = useEditorStore((s) => s.patch);
  if (declined.includes(id) || !canOfferCut(plan, id)) return null;
  const sink = plan.items[id]!;
  const at = toScreen(vp, sink);
  return (
    <div className="cut-popup" role="dialog" aria-label="Cut a hole for the sink" style={{ left: at.x + 24, top: at.y + 24 }}>
      <div className="relation-title">Cut a hole for this sink?</div>
      <p className="muted hint">The block under it gets a hole the exact shape of the sink, all the way through.</p>
      <button className="btn" onClick={() => apply((p) => setCut(p, id, true))}>Cut the hole</button>
      <button className="btn" onClick={() => patch({ cutDeclined: [...declined, id] })}>Keep the block solid</button>
    </div>
  );
}
