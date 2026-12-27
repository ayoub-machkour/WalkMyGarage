import { hasCrop, keptBox } from '../../model/crop';
import { isCeilingPanel } from '../../model/ceiling';
import { holesIn } from '../../model/cuts';
import { drawOrder } from '../../model/platform';
import { stepCount } from '../../model/stairs';
import type { Id, Item, Vec2 } from '../../model/types';
import { palette } from '../../ui/theme';
import { rotationHandle } from '../itemHandles';
import { toScreen, type Viewport } from '../viewport';
import { itemName, itemSymbol } from './itemSymbols';

interface Props {
  vp: Viewport;
  items: readonly Item[];
  /** Selected objects; the rotation handle shows only when exactly one is selected. */
  selected: ReadonlySet<Id>;
  hovered: Id | null;
}

const deg = (rad: number) => (rad * 180) / Math.PI;

/** The kept part of a cropped object, in the object's own axes (pixels). */
function CropClipPath({ item, scale }: { item: Item; scale: number }) {
  const k = keptBox(item);
  return (
    <clipPath id={`crop-${item.id}`}>
      <rect x={k.x0 * scale} y={k.z0 * scale} width={(k.x1 - k.x0) * scale} height={(k.z1 - k.z0) * scale} />
    </clipPath>
  );
}

/** Outlines of the holes cut through a block (sink openings). */
function CutHoles({ holes, scale }: { holes: readonly (readonly Vec2[])[]; scale: number }) {
  return (
    <>
      {holes.map((h, i) => (
        <polygon
          key={i}
          points={h.map((p) => `${p.x * scale},${p.y * scale}`).join(' ')}
          fill="#fff"
          fillOpacity={0.75}
          stroke={palette.accent}
          strokeWidth={1}
          strokeDasharray="4 3"
        />
      ))}
    </>
  );
}

/** A faint dashed outline where the cropped-away part used to be. */
function CutAway({ item, scale }: { item: Item; scale: number }) {
  return (
    <rect
      x={(-item.width / 2) * scale}
      y={(-item.depth / 2) * scale}
      width={item.width * scale}
      height={item.depth * scale}
      fill="none"
      stroke={palette.accent}
      strokeWidth={0.8}
      strokeDasharray="2 4"
      opacity={0.5}
    />
  );
}

function SelectionFrame({ vp, item, handle: withHandle }: { vp: Viewport; item: Item; handle: boolean }) {
  const c = toScreen(vp, item);
  const w = item.width * vp.scale + 8;
  const d = item.depth * vp.scale + 8;
  const handle = toScreen(vp, rotationHandle(item, vp.scale));
  return (
    <g pointerEvents="none">
      <g transform={`translate(${c.x} ${c.y}) rotate(${deg(item.rotation)})`}>
        <rect x={-w / 2} y={-d / 2} width={w} height={d} fill="none" stroke={palette.accent} strokeWidth={1.5} strokeDasharray={item.locked ? '3 3' : '6 3'} />
      </g>
      {withHandle && !item.locked && (
        <>
          <line
            x1={c.x + Math.sin(item.rotation) * (d / 2)}
            y1={c.y - Math.cos(item.rotation) * (d / 2)}
            x2={handle.x}
            y2={handle.y}
            stroke={palette.accent}
            strokeWidth={1.2}
          />
          <circle cx={handle.x} cy={handle.y} r={7} fill={palette.panel} stroke={palette.accent} strokeWidth={2} />
          <path d={`M ${handle.x - 3} ${handle.y - 1} a 3 3 0 1 1 1 3`} fill="none" stroke={palette.accent} strokeWidth={1.2} />
        </>
      )}
    </g>
  );
}

/** Furniture and structure, drawn as top-view symbols with optional labels. */
export function ItemsLayer({ vp, items, selected, hovered }: Props) {
  const selectedItems = items.filter((i) => selected.has(i.id));
  return (
    <g>
      {drawOrder(items).map((item) => {
        const c = toScreen(vp, item);
        return (
          <g key={item.id} data-item={item.id} opacity={item.id === hovered && !selected.has(item.id) ? 0.85 : 1}>
            <g transform={`translate(${c.x} ${c.y}) rotate(${deg(item.rotation)})`}>
              {hasCrop(item) && <CropClipPath item={item} scale={vp.scale} />}
              <g clipPath={hasCrop(item) ? `url(#crop-${item.id})` : undefined}>
                {itemSymbol(item.type, item.width * vp.scale, item.depth * vp.scale, vp.scale, item.type === 'stairs' ? stepCount(item) : undefined)}
              </g>
              {hasCrop(item) && <CutAway item={item} scale={vp.scale} />}
              {item.type === 'block' && <CutHoles holes={holesIn(item, items)} scale={vp.scale} />}
            </g>
          </g>
        );
      })}
      {/* Names in their own pass so no symbol drawn later can cover them. */}
      {items.map((item) => {
        const c = toScreen(vp, item);
        const w = item.width * vp.scale;
        const d = item.depth * vp.scale;
        const active = item.id === hovered || selected.has(item.id);
        const fits = w > 70 && d > 26;
        // Ceiling panels and small lights stay unnamed until picked, so they do not clutter the plan.
        const quiet = isCeilingPanel(item) || item.type === 'downlight' || item.type === 'wall-sconce';
        if (item.type === 'column' || !(fits || active) || (quiet && !active)) return null;
        // Small objects get their name under the symbol so it never hides the drawing.
        const below = Math.hypot(w, d) / 2 + 10;
        return (
          <text
            key={item.id}
            className={`item-label${active ? ' active' : ''}`}
            x={c.x}
            y={fits ? c.y : c.y + below}
            textAnchor="middle"
            dominantBaseline="middle"
          >
            {itemName(item.type)}
          </text>
        );
      })}
      {selectedItems.map((item) => (
        <SelectionFrame key={item.id} vp={vp} item={item} handle={selectedItems.length === 1} />
      ))}
    </g>
  );
}
