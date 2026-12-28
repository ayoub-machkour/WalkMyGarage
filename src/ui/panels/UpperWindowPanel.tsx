import { updateUpperWindow } from '../../model/upper';
import type { UpperWindows } from '../../model/types';
import { usePlanStore } from '../../store/planStore';
import { NumberField } from '../NumberField';
import { Section } from './Section';

const KINDS = ['big', 'shutter', 'side', 'stair'] as const;
const TITLES: Record<keyof UpperWindows, string> = {
  big: 'Big window (side bays, every floor)',
  shutter: 'Small shuttered window (middle bay)',
  side: 'Small window (left side)',
  stair: 'Stairwell window (left side)',
};

const isKind = (v: string): v is keyof UpperWindows => (KINDS as readonly string[]).includes(v);

/** Size of one kind of upper-floor window: it applies to every window of that kind at once. */
export function UpperWindowPanel({ kind }: { kind: string }) {
  const upper = usePlanStore((s) => s.plan.settings.upper);
  const apply = usePlanStore((s) => s.apply);
  if (!upper || !isKind(kind)) return null;
  const size = upper.windows[kind];
  return (
    <Section title={TITLES[kind]}>
      <p className="muted hint">These sizes apply to every window of this kind.</p>
      <NumberField label="Width" value={size.width} min={0.3} max={4} onCommit={(v) => apply((p) => updateUpperWindow(p, kind, { width: v }))} />
      <NumberField label="Height" value={size.height} min={0.3} max={3} onCommit={(v) => apply((p) => updateUpperWindow(p, kind, { height: v }))} />
      {kind !== 'stair' && (
        <NumberField label="Above floor" value={size.sill} min={0} max={2.5} onCommit={(v) => apply((p) => updateUpperWindow(p, kind, { sill: v }))} />
      )}
    </Section>
  );
}
