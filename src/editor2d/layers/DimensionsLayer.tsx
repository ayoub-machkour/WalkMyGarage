import type { PlanGeometry } from '../../geometry/derive';
import { add, distance, normalize, scale, sub } from '../../geometry/vec';
import type { Id, Plan, Vec2 } from '../../model/types';
import { palette } from '../../ui/theme';
import { toScreen, type Viewport } from '../viewport';
import { fmt, readableAngle } from './svg';

const GAP_PX = 16;
const TICK_PX = 5;

export interface DimensionAnchor {
  wallId: Id;
  /** Screen position of the label. */
  at: Vec2;
}

/** Screen-space placement of a wall's dimension line on its outer side. */
export function dimensionLine(vp: Viewport, plan: Plan, geometry: PlanGeometry, wallId: Id) {
  const wall = plan.walls[wallId]!;
  const w = geometry.walls.find((g) => g.id === wallId)!;
  const a = toScreen(vp, plan.nodes[wall.a]!);
  const b = toScreen(vp, plan.nodes[wall.b]!);
  const push = (wall.thickness / 2) * vp.scale + GAP_PX;
  const n = w.outward;
  const p1 = add(a, scale(n, push));
  const p2 = add(b, scale(n, push));
  const mid = scale(add(p1, p2), 0.5);
  return { a, b, p1, p2, n, mid, label: add(mid, scale(n, 9)) };
}

interface Props {
  vp: Viewport;
  plan: Plan;
  geometry: PlanGeometry;
  showAll: boolean;
  selectedWall: Id | null;
  onSelect: (wallId: Id) => void;
  onEdit: (wallId: Id) => void;
}

export function DimensionsLayer({ vp, plan, geometry, showAll, selectedWall, onSelect, onEdit }: Props) {
  const ids = showAll ? Object.keys(plan.walls) : selectedWall ? [selectedWall] : [];
  return (
    <g className="dimensions">
      {ids.map((id) => {
        const wall = plan.walls[id];
        if (!wall) return null;
        const d = dimensionLine(vp, plan, geometry, id);
        const length = distance(plan.nodes[wall.a]!, plan.nodes[wall.b]!);
        if (distance(d.p1, d.p2) < 24) return null;
        const dir = normalize(sub(d.p2, d.p1));
        const tick = (p: Vec2) => {
          const t = scale(add(dir, d.n), TICK_PX / Math.SQRT2);
          return <line x1={p.x - t.x} y1={p.y - t.y} x2={p.x + t.x} y2={p.y + t.y} />;
        };
        const active = id === selectedWall;
        return (
          <g key={id} stroke={palette.dimension} strokeWidth={1} opacity={active ? 1 : 0.7}>
            <line x1={d.a.x} y1={d.a.y} x2={d.p1.x + d.n.x * 4} y2={d.p1.y + d.n.y * 4} strokeOpacity={0.4} />
            <line x1={d.b.x} y1={d.b.y} x2={d.p2.x + d.n.x * 4} y2={d.p2.y + d.n.y * 4} strokeOpacity={0.4} />
            <line x1={d.p1.x} y1={d.p1.y} x2={d.p2.x} y2={d.p2.y} />
            {tick(d.p1)}
            {tick(d.p2)}
            <text
              className={`dim-label${active ? ' active' : ''}`}
              x={d.label.x}
              y={d.label.y}
              textAnchor="middle"
              dominantBaseline="middle"
              transform={`rotate(${readableAngle(dir)} ${d.label.x} ${d.label.y})`}
              onPointerDown={(e) => {
                e.stopPropagation();
                onSelect(id);
              }}
              onDoubleClick={(e) => {
                e.stopPropagation();
                onEdit(id);
              }}
            >
              {fmt(length)}
            </text>
          </g>
        );
      })}
    </g>
  );
}
