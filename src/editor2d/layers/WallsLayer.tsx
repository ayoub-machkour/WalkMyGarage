import type { PlanGeometry } from '../../geometry/derive';
import type { Id, Plan } from '../../model/types';
import { palette } from '../../ui/theme';
import { toScreen, type Viewport } from '../viewport';
import { points } from './svg';

interface Props {
  vp: Viewport;
  plan: Plan;
  geometry: PlanGeometry;
  selectedWalls: ReadonlySet<Id>;
  hoveredWall: Id | null;
}

/** Small padlock at the middle of a fixed wall. */
function LockMark({ vp, plan, id }: { vp: Viewport; plan: Plan; id: Id }) {
  const wall = plan.walls[id]!;
  const a = toScreen(vp, plan.nodes[wall.a]!);
  const b = toScreen(vp, plan.nodes[wall.b]!);
  const x = (a.x + b.x) / 2;
  const y = (a.y + b.y) / 2;
  return (
    <g transform={`translate(${x} ${y})`} pointerEvents="none">
      <circle r={8} fill="#fff" stroke={palette.accent} strokeWidth={1.2} />
      <rect x={-3.5} y={-1} width={7} height={5} rx={1} fill={palette.accent} />
      <path d="M -2.4 -1 V -3 a 2.4 2.4 0 0 1 4.8 0 V -1" fill="none" stroke={palette.accent} strokeWidth={1.2} />
    </g>
  );
}

/** Walls cut at window-sill height: solid where full height, open at doors and windows. */
export function WallsLayer({ vp, plan, geometry, selectedWalls, hoveredWall }: Props) {
  return (
    <g>
      {geometry.hubs.map((hub) => (
        <polygon key={hub.nodeId} points={points(vp, hub.polygon)} fill={palette.wall2d} />
      ))}
      {geometry.walls.map((w) => {
        const height = plan.walls[w.id]!.height;
        const selected = selectedWalls.has(w.id);
        const color = selected ? palette.wallSelected : palette.wall2d;
        return (
          <g key={w.id} data-wall={w.id} opacity={w.id === hoveredWall && !selected ? 0.82 : 1}>
            {w.pieces
              .filter((p) => p.z0 === 0 && p.z1 === height)
              .map((p, i) => (
                <polygon key={i} points={points(vp, p.polygon)} fill={color} stroke={color} strokeWidth={0.5} />
              ))}
            {plan.walls[w.id]!.locked && <LockMark vp={vp} plan={plan} id={w.id} />}
          </g>
        );
      })}
    </g>
  );
}
