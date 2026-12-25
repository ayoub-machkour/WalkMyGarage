import { palette } from '../../ui/theme';
import type { Viewport } from '../viewport';

const STEPS = [0.1, 0.5, 1, 5, 10];

/** Minor/major grid drawn with SVG patterns so it costs nothing to pan or zoom. */
export function GridLayer({ vp }: { vp: Viewport }) {
  const minor = STEPS.find((s) => s * vp.scale >= 10) ?? 10;
  const major = STEPS.find((s) => s >= minor * 5) ?? minor * 5;
  const m = minor * vp.scale;
  const M = major * vp.scale;
  return (
    <>
      <defs>
        <pattern id="grid-minor" width={m} height={m} x={vp.ox} y={vp.oy} patternUnits="userSpaceOnUse">
          <path d={`M ${m} 0 L 0 0 0 ${m}`} fill="none" stroke={palette.gridMinor} strokeWidth={1} />
        </pattern>
        <pattern id="grid-major" width={M} height={M} x={vp.ox} y={vp.oy} patternUnits="userSpaceOnUse">
          <rect width={M} height={M} fill="url(#grid-minor)" />
          <path d={`M ${M} 0 L 0 0 0 ${M}`} fill="none" stroke={palette.gridMajor} strokeWidth={1} />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={palette.canvas} />
      <rect width="100%" height="100%" fill="url(#grid-major)" />
    </>
  );
}
