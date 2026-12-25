import type { Id, Item } from '../../model/types';
import { palette } from '../../ui/theme';
import { rotationHandle } from '../itemHandles';
import { toScreen, type Viewport } from '../viewport';
import { itemName, itemSymbol } from './itemSymbols';

interface Props {
  vp: Viewport;
  items: readonly Item[];
  selected: Id | null;
  hovered: Id | null;
}

const deg = (rad: number) => (rad * 180) / Math.PI;

function SelectionFrame({ vp, item }: { vp: Viewport; item: Item }) {
  const c = toScreen(vp, item);
  const w = item.width * vp.scale + 8;
  const d = item.depth * vp.scale + 8;
  const handle = toScreen(vp, rotationHandle(item, vp.scale));
  return (
    <g pointerEvents="none">
      <g transform={`translate(${c.x} ${c.y}) rotate(${deg(item.rotation)})`}>
        <rect x={-w / 2} y={-d / 2} width={w} height={d} fill="none" stroke={palette.accent} strokeWidth={1.5} strokeDasharray={item.locked ? '3 3' : '6 3'} />
      </g>
      {!item.locked && (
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
  const selectedItem = items.find((i) => i.id === selected);
  return (
    <g>
      {items.map((item) => {
        const c = toScreen(vp, item);
        const w = item.width * vp.scale;
        const d = item.depth * vp.scale;
        const showLabel = w > 46 && d > 18 && item.type !== 'column';
        return (
          <g key={item.id} opacity={item.id === hovered && item.id !== selected ? 0.8 : 1}>
            <g transform={`translate(${c.x} ${c.y}) rotate(${deg(item.rotation)})`}>{itemSymbol(item.type, w, d, vp.scale)}</g>
            {showLabel && (
              <text className="item-label" x={c.x} y={c.y} textAnchor="middle" dominantBaseline="middle">
                {itemName(item.type)}
              </text>
            )}
          </g>
        );
      })}
      {selectedItem && <SelectionFrame vp={vp} item={selectedItem} />}
    </g>
  );
}
