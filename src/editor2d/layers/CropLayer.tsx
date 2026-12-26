import { cropOf, keptBox, type CropSide } from '../../model/crop';
import type { Item, Vec2 } from '../../model/types';
import { palette } from '../../ui/theme';
import { toScreen, type Viewport } from '../viewport';

const deg = (rad: number) => (rad * 180) / Math.PI;

/** Where each edge handle sits, in the object's own axes (metres, centred on it). */
export function cropHandles(item: Item): Record<CropSide, Vec2> {
  const k = keptBox(item);
  const mx = (k.x0 + k.x1) / 2;
  const mz = (k.z0 + k.z1) / 2;
  return { left: { x: k.x0, y: mz }, right: { x: k.x1, y: mz }, back: { x: mx, y: k.z0 }, front: { x: mx, y: k.z1 } };
}

/** Plan position of a handle. */
export function cropHandlePoint(item: Item, side: CropSide): Vec2 {
  const h = cropHandles(item)[side];
  const cos = Math.cos(item.rotation);
  const sin = Math.sin(item.rotation);
  return { x: item.x + h.x * cos - h.y * sin, y: item.y + h.x * sin + h.y * cos };
}

/** Edge handles to crop an object: drag one inward to cut that side away. */
export function CropLayer({ vp, item }: { vp: Viewport; item: Item }) {
  const c = toScreen(vp, item);
  const s = vp.scale;
  const k = keptBox(item);
  const crop = cropOf(item);
  return (
    <g pointerEvents="none" data-crop-handles={item.id}>
      <g transform={`translate(${c.x} ${c.y}) rotate(${deg(item.rotation)})`}>
        <rect
          x={(-item.width / 2) * s - 3}
          y={(-item.depth / 2) * s - 3}
          width={item.width * s + 6}
          height={item.depth * s + 6}
          fill="none"
          stroke={palette.accent}
          strokeWidth={1}
          strokeDasharray="3 4"
        />
        <rect x={k.x0 * s} y={k.z0 * s} width={(k.x1 - k.x0) * s} height={(k.z1 - k.z0) * s} fill={palette.accent} fillOpacity={0.08} stroke={palette.accent} strokeWidth={2} />
        {(Object.keys(cropHandles(item)) as CropSide[]).map((side) => {
          const h = cropHandles(item)[side];
          return (
            <g key={side} transform={`translate(${h.x * s} ${h.y * s})`}>
              <circle r={8} fill="#fff" stroke={palette.accent} strokeWidth={2} />
              <circle r={2.5} fill={palette.accent} />
              {crop[side] > 0 && (
                <text y={side === 'back' ? -14 : 20} textAnchor="middle" fontSize={11} fontWeight={600} fill={palette.accent} stroke="#fff" strokeWidth={3} paintOrder="stroke">
                  {crop[side].toFixed(2)} m
                </text>
              )}
            </g>
          );
        })}
      </g>
    </g>
  );
}
