import type { Clearance, Side } from '../../geometry/clearance';
import type { Guide } from '../../geometry/guides';
import { palette } from '../../ui/theme';
import { toScreen, type Viewport } from '../viewport';
import { fmt } from './svg';

/** Screen position of a clearance label: the middle of its line, nudged off it. */
export function clearanceLabelAt(vp: Viewport, c: Clearance) {
  const a = toScreen(vp, c.from);
  const b = toScreen(vp, c.to);
  const horizontal = c.side === 'left' || c.side === 'right';
  return { x: (a.x + b.x) / 2 + (horizontal ? 0 : 10), y: (a.y + b.y) / 2 + (horizontal ? -10 : 0) };
}

interface Props {
  vp: Viewport;
  clearances: readonly Clearance[];
  onEdit: (side: Side) => void;
}

/**
 * Distances from the selected object to the nearest wall faces. Double-click
 * (or double-tap) a label to type the exact distance; the object moves to match.
 */
export function ClearanceLayer({ vp, clearances, onEdit }: Props) {
  return (
    <g className="clearances">
      {clearances.map((c) => {
        const a = toScreen(vp, c.from);
        const b = toScreen(vp, c.to);
        if (Math.hypot(b.x - a.x, b.y - a.y) < 6) return null;
        const label = clearanceLabelAt(vp, c);
        const horizontal = c.side === 'left' || c.side === 'right';
        const tick = (p: { x: number; y: number }) =>
          horizontal ? <line x1={p.x} x2={p.x} y1={p.y - 4} y2={p.y + 4} /> : <line x1={p.x - 4} x2={p.x + 4} y1={p.y} y2={p.y} />;
        return (
          <g key={c.side} stroke={palette.clearance} strokeWidth={1.2}>
            <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} strokeDasharray="4 3" />
            {tick(a)}
            {tick(b)}
            <text
              className="clearance-label"
              x={label.x}
              y={label.y}
              textAnchor="middle"
              dominantBaseline="middle"
              onPointerDown={(e) => e.stopPropagation()}
              onDoubleClick={(e) => {
                e.stopPropagation();
                onEdit(c.side);
              }}
            >
              {fmt(c.distance)}
            </text>
          </g>
        );
      })}
    </g>
  );
}

/** Smart alignment guides drawn across the plan while an object is dragged. */
export function GuidesLayer({ vp, guides }: { vp: Viewport; guides: readonly Guide[] }) {
  return (
    <g pointerEvents="none">
      {guides.map((g, i) => {
        const p1 = toScreen(vp, g.axis === 'x' ? { x: g.value, y: g.from } : { x: g.from, y: g.value });
        const p2 = toScreen(vp, g.axis === 'x' ? { x: g.value, y: g.to } : { x: g.to, y: g.value });
        return <line key={i} x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke={palette.guide} strokeWidth={1} strokeDasharray="5 3" />;
      })}
    </g>
  );
}
