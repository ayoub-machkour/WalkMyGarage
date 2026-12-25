import type { ReactNode } from 'react';
import { catalogEntry } from '../../catalog/catalog';
import { repeatCount } from '../../model/limits';
import { palette } from '../../ui/theme';

const LINE = '#6b6258';
const FILL = '#fffdf9';
const WOOD = '#ead8c0';
const GREEN = '#b9cf9c';

/**
 * Top-view symbol drawn in item-local pixels: centred on 0,0, width along x,
 * depth along y, "back" of the item towards -y. `scale` is pixels per metre.
 */
export function itemSymbol(type: string, w: number, d: number, scale: number): ReactNode {
  const hw = w / 2;
  const hd = d / 2;
  const box = (fill = FILL, extra: object = {}) => (
    <rect x={-hw} y={-hd} width={w} height={d} rx={Math.min(w, d) * 0.08} fill={fill} stroke={LINE} strokeWidth={1} {...extra} />
  );
  const back = (ratio: number) => <rect x={-hw} y={-hd} width={w} height={d * ratio} fill="#d9cdbd" stroke={LINE} strokeWidth={1} />;
  switch (type) {
    case 'column':
      return <rect x={-hw} y={-hd} width={w} height={d} fill={palette.wall2d} />;
    case 'round-column':
      return <ellipse rx={hw} ry={hd} fill={palette.wall2d} />;
    case 'stairs': {
      const TREAD = 0.28;
      const n = Math.max(2, repeatCount(d / (TREAD * scale)));
      return (
        <g>
          {box()}
          {Array.from({ length: n - 1 }, (_, i) => {
            const y = -hd + ((i + 1) * d) / n;
            return <line key={i} x1={-hw} x2={hw} y1={y} y2={y} stroke={LINE} strokeWidth={0.8} />;
          })}
          <line x1={0} x2={0} y1={hd - 4} y2={-hd + 8} stroke={palette.accent} strokeWidth={1.5} />
          <path d={`M ${-5} ${-hd + 14} L 0 ${-hd + 6} L 5 ${-hd + 14}`} fill="none" stroke={palette.accent} strokeWidth={1.5} />
        </g>
      );
    }
    case 'chair':
    case 'bistro-chair':
      return (
        <g>
          {box()}
          {back(0.22)}
        </g>
      );
    case 'bench':
      return (
        <g>
          {box('#f1e4d2')}
          {back(0.3)}
        </g>
      );
    case 'armchair':
    case 'sofa':
      return (
        <g>
          {box('#efe3d3')}
          {back(0.25)}
          <rect x={-hw} y={-hd} width={w * 0.12} height={d} fill="#d9cdbd" stroke={LINE} strokeWidth={1} />
          <rect x={hw - w * 0.12} y={-hd} width={w * 0.12} height={d} fill="#d9cdbd" stroke={LINE} strokeWidth={1} />
        </g>
      );
    case 'stool':
    case 'water-softener':
      return <ellipse rx={hw} ry={hd} fill={FILL} stroke={LINE} strokeWidth={1} />;
    case 'table-round':
      return <ellipse rx={hw} ry={hd} fill={WOOD} stroke={LINE} strokeWidth={1} />;
    case 'table-square':
    case 'table-long':
    case 'counter':
      return (
        <g>
          {box(WOOD)}
          {type === 'counter' && <line x1={-hw + 4} x2={hw - 4} y1={-hd + d * 0.35} y2={-hd + d * 0.35} stroke={LINE} strokeWidth={0.6} />}
        </g>
      );
    case 'bed':
      return (
        <g>
          {box()}
          <rect x={-hw + w * 0.08} y={-hd + d * 0.05} width={w * 0.38} height={d * 0.14} rx={3} fill="#eee6da" stroke={LINE} strokeWidth={0.8} />
          <rect x={w * 0.04} y={-hd + d * 0.05} width={w * 0.38} height={d * 0.14} rx={3} fill="#eee6da" stroke={LINE} strokeWidth={0.8} />
          <rect x={-hw} y={-hd + d * 0.3} width={w} height={d * 0.7} fill="#e3eaf0" stroke={LINE} strokeWidth={0.8} />
        </g>
      );
    case 'plant':
    case 'tree':
      return (
        <g>
          <ellipse rx={hw} ry={hd} fill={GREEN} stroke="#7d9460" strokeWidth={1} />
          <ellipse rx={hw * 0.45} ry={hd * 0.45} fill="none" stroke="#7d9460" strokeWidth={0.8} />
        </g>
      );
    case 'rug':
      return box('#f3e6d6', { strokeDasharray: '4 3' });
    case 'tv':
    case 'ac-unit':
    case 'cctv':
      return box('#dfe6ea');
    default:
      return box();
  }
}

export function itemName(type: string): string {
  return catalogEntry(type)?.name ?? type;
}
