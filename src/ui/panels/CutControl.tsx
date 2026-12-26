import { blockUnder, setCut } from '../../model/cuts';
import { usePlanStore } from '../../store/planStore';

/** Panel switch: cut this sink's spot out of the block it sits in. */
export function CutControl({ id }: { id: string }) {
  const plan = usePlanStore((s) => s.plan);
  const apply = usePlanStore((s) => s.apply);
  const item = plan.items[id];
  if (!item) return null;
  const block = blockUnder(plan, id);
  const on = !!item.cutInto && !!plan.items[item.cutInto];
  return (
    <label className="check" title={block || on ? '' : 'Place the sink inside a block first'}>
      <input type="checkbox" checked={on} disabled={!block && !on} onChange={(e) => apply((p) => setCut(p, id, e.target.checked))} />
      Cut a hole in the block for this sink
    </label>
  );
}
