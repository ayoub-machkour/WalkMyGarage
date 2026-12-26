import { baseRect } from '../../model/base';
import type { Plan } from '../../model/types';
import { toScreen, type Viewport } from '../viewport';

/** Outline of the building's ground slab, drawn under everything else. */
export function BaseLayer({ vp, plan }: { vp: Viewport; plan: Plan }) {
  const rect = baseRect(plan);
  if (!rect) return null;
  const a = toScreen(vp, { x: rect.x0, y: rect.y0 });
  const b = toScreen(vp, { x: rect.x1, y: rect.y1 });
  return (
    <rect
      x={a.x}
      y={a.y}
      width={b.x - a.x}
      height={b.y - a.y}
      fill={plan.settings.base!.color}
      fillOpacity={0.25}
      stroke={plan.settings.base!.color}
      strokeWidth={1.5}
      strokeDasharray="8 4"
      pointerEvents="none"
    />
  );
}
