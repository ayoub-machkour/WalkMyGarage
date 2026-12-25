import type { Id, Plan } from '../../model/types';
import { palette } from '../../ui/theme';
import { toScreen, type Viewport } from '../viewport';

interface Props {
  vp: Viewport;
  plan: Plan;
  selectedNode: Id | null;
  hoveredNode: Id | null;
}

/** Corner handles for the select tool. */
export function HandlesLayer({ vp, plan, selectedNode, hoveredNode }: Props) {
  return (
    <g>
      {Object.values(plan.nodes).map((n) => {
        const s = toScreen(vp, n);
        const hot = n.id === selectedNode || n.id === hoveredNode;
        return (
          <circle
            key={n.id}
            cx={s.x}
            cy={s.y}
            r={hot ? 6 : 4}
            fill={n.id === selectedNode ? palette.accent : palette.panel}
            stroke={hot ? palette.accent : palette.wall2d}
            strokeWidth={1.5}
          />
        );
      })}
    </g>
  );
}
