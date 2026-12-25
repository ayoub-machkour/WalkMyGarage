import { useViewStore } from '../../view3d/viewStore';
import { toScreen, type Viewport } from '../viewport';

/** Where the walker stands on the plan and which way they look, while walking in 3D. */
export function WalkerLayer({ vp }: { vp: Viewport }) {
  const walker = useViewStore((s) => s.walker);
  if (!walker) return null;
  const c = toScreen(vp, walker);
  // yaw is clockwise from north (up the plan): forward is (sin yaw, -cos yaw).
  const deg = (walker.yaw * 180) / Math.PI;
  return (
    <g className="walker" pointerEvents="none" data-walker data-x={walker.x.toFixed(2)} data-y={walker.y.toFixed(2)} transform={`translate(${c.x} ${c.y}) rotate(${deg})`}>
      <path d="M0,0 L-42,-70 A82,82 0 0 1 42,-70 Z" fill="#c8643d" fillOpacity={0.18} />
      <circle r={7} fill="#c8643d" stroke="#fff" strokeWidth={2} />
      <path d="M0,-12 L4,-6 L-4,-6 Z" fill="#fff" />
    </g>
  );
}
