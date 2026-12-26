import { measure, shapeOf, type MeasureHit } from '../../geometry/measure';
import type { Plan } from '../../model/types';
import { palette } from '../../ui/theme';
import { toScreen, type Viewport } from '../viewport';

interface Props {
  vp: Viewport;
  plan: Plan;
  first: MeasureHit | null;
  second: MeasureHit | null;
}

const fmt = (m: number) => `${m.toFixed(2)} m`;

/** The two picked things, the shortest line between them, and a readout of the distances. */
export function MeasureLayer({ vp, plan, first, second }: Props) {
  const a = first ? shapeOf(plan, first) : null;
  const b = second ? shapeOf(plan, second) : null;
  const outline = (s: NonNullable<typeof a>, key: string) => (
    <polygon
      key={key}
      points={s.polygon.map((p) => `${toScreen(vp, p).x},${toScreen(vp, p).y}`).join(' ')}
      fill={palette.accent}
      fillOpacity={0.14}
      stroke={palette.accent}
      strokeWidth={1.6}
    />
  );
  if (!a) return null;
  if (!b) return <g pointerEvents="none">{outline(a, 'a')}</g>;
  const m = measure(a, b);
  const p = toScreen(vp, m.from);
  const q = toScreen(vp, m.to);
  const c1 = toScreen(vp, a.center);
  const c2 = toScreen(vp, b.center);
  return (
    <g pointerEvents="none" data-measure="shown">
      {outline(a, 'a')}
      {outline(b, 'b')}
      <line x1={c1.x} y1={c1.y} x2={c2.x} y2={c2.y} stroke={palette.accent} strokeWidth={1} strokeDasharray="4 4" opacity={0.7} />
      {m.gap > 0 && (
        <>
          <line x1={p.x} y1={p.y} x2={q.x} y2={q.y} stroke={palette.accent} strokeWidth={2.2} />
          <circle cx={p.x} cy={p.y} r={3.5} fill={palette.accent} />
          <circle cx={q.x} cy={q.y} r={3.5} fill={palette.accent} />
          <text x={(p.x + q.x) / 2 + 6} y={(p.y + q.y) / 2 - 6} fontSize={13} fontWeight={600} fill={palette.accent} stroke="#fff" strokeWidth={3} paintOrder="stroke">
            {fmt(m.gap)}
          </text>
        </>
      )}
    </g>
  );
}

/** Text readout of a finished measure (for the HUD over the canvas). */
export function measureSummary(plan: Plan, first: MeasureHit, second: MeasureHit): string[] | null {
  const a = shapeOf(plan, first);
  const b = shapeOf(plan, second);
  if (!a || !b) return null;
  const m = measure(a, b);
  return [
    `${a.label} to ${b.label}`,
    `Closest distance: ${fmt(m.gap)}`,
    `Centre to centre: ${fmt(m.centers)}`,
    `Across: ${fmt(Math.abs(m.dx))} · Down: ${fmt(Math.abs(m.dy))}`,
  ];
}
