import type { Underlay } from '../../model/types';
import { toScreen, type Viewport } from '../viewport';

export function UnderlayLayer({ vp, underlay }: { vp: Viewport; underlay: Underlay | null }) {
  if (!underlay || !underlay.visible) return null;
  const origin = toScreen(vp, underlay);
  const metresPerPx = underlay.scale * vp.scale;
  return (
    <image
      href={underlay.src}
      x={origin.x}
      y={origin.y}
      width={underlay.widthPx * metresPerPx}
      height={underlay.heightPx * metresPerPx}
      opacity={underlay.opacity}
      preserveAspectRatio="none"
      pointerEvents="none"
    />
  );
}
