import type { SizeLine, SizeSide } from '../../geometry/itemSize';
import { palette } from '../../ui/theme';
import { toScreen, type Viewport } from '../viewport';
import { fmt } from './svg';

/** Gap between an object's edge and its dimension line, in pixels. */
const OFFSET = 16;

/** Screen position of a size label: the middle of its line, off the object. */
export function sizeLabelAt(vp: Viewport, line: SizeLine) {
  const a = toScreen(vp, line.from);
  const b = toScreen(vp, line.to);
  return { x: (a.x + b.x) / 2 + line.outward.x * (OFFSET + 8), y: (a.y + b.y) / 2 + line.outward.y * (OFFSET + 8) };
}

interface Props {
  vp: Viewport;
  lines: readonly SizeLine[];
  onEdit: (side: SizeSide) => void;
}

/** The selected object's width and depth as dimension lines; double-click a figure to type it. */
export function ItemSizeLayer({ vp, lines, onEdit }: Props) {
  return (
    <g className="item-size" stroke={palette.dimension} strokeWidth={1.2}>
      {lines.map((l) => {
        const o = { x: l.outward.x * OFFSET, y: l.outward.y * OFFSET };
        const a = toScreen(vp, l.from);
        const b = toScreen(vp, l.to);
        const p1 = { x: a.x + o.x, y: a.y + o.y };
        const p2 = { x: b.x + o.x, y: b.y + o.y };
        const label = sizeLabelAt(vp, l);
        return (
          <g key={l.side}>
            <line x1={a.x + o.x * 0.25} y1={a.y + o.y * 0.25} x2={p1.x + o.x * 0.15} y2={p1.y + o.y * 0.15} strokeOpacity={0.6} />
            <line x1={b.x + o.x * 0.25} y1={b.y + o.y * 0.25} x2={p2.x + o.x * 0.15} y2={p2.y + o.y * 0.15} strokeOpacity={0.6} />
            <line x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} />
            <circle cx={p1.x} cy={p1.y} r={2.2} fill={palette.dimension} />
            <circle cx={p2.x} cy={p2.y} r={2.2} fill={palette.dimension} />
            <text
              className="size-label"
              data-size={l.side}
              x={label.x}
              y={label.y}
              textAnchor="middle"
              dominantBaseline="middle"
              stroke="none"
              fill={palette.dimension}
              onPointerDown={(e) => e.stopPropagation()}
              onDoubleClick={(e) => {
                e.stopPropagation();
                onEdit(l.side);
              }}
            >
              {fmt(l.value)}
            </text>
          </g>
        );
      })}
    </g>
  );
}
