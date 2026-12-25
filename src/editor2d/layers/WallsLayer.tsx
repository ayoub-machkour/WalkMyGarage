import type { PlanGeometry } from '../../geometry/derive';
import type { Id, Plan } from '../../model/types';
import { palette } from '../../ui/theme';
import type { Viewport } from '../viewport';
import { points } from './svg';

interface Props {
  vp: Viewport;
  plan: Plan;
  geometry: PlanGeometry;
  selectedWalls: ReadonlySet<Id>;
  hoveredWall: Id | null;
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
          </g>
        );
      })}
    </g>
  );
}
