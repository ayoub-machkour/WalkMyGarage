import type { ReactNode } from 'react';
import { cofferCells } from '../../model/ceiling';
import { catalogEntry } from '../../catalog/catalog';
import { repeatCount } from '../../model/limits';
import { palette } from '../../ui/theme';

/** Plan-symbol colours: strong outlines and material tints so objects read at a glance. */
const C = {
  line: '#3f3832',
  soft: '#7a6f64',
  fabric: '#e8d9c4',
  fabricDark: '#b8977a',
  velvet: '#9fbfae',
  velvetDark: '#4f7d68',
  leather: '#d2a383',
  leatherDark: '#8a4f33',
  wood: '#d9b48a',
  walnut: '#a87653',
  marble: '#f6f4f0',
  steel: '#dde3e7',
  steelLine: '#55616b',
  glass: '#d6ecf2',
  glassLine: '#4d8ba0',
  dark: '#2c2f33',
  green: '#a9c98a',
  greenDark: '#5f8a4a',
  brass: '#c9a45c',
  led: '#ffd98a',
  paper: '#fffdf9',
};

const SW = 1.3;

/**
 * Top-view symbol drawn in item-local pixels: centred on 0,0, width along x,
 * depth along y, "back" of the item towards -y. `scale` is pixels per metre.
 */
export function itemSymbol(type: string, w: number, d: number, scale: number, steps?: number): ReactNode {
  const hw = w / 2;
  const hd = d / 2;
  const m = (metres: number) => metres * scale;
  const rect = (x: number, y: number, rw: number, rh: number, fill: string, stroke = C.line, extra: object = {}) => (
    <rect x={x} y={y} width={Math.max(0, rw)} height={Math.max(0, rh)} fill={fill} stroke={stroke} strokeWidth={SW} {...extra} />
  );
  const body = (fill: string, stroke = C.line, rx = Math.min(w, d) * 0.08) => rect(-hw, -hd, w, d, fill, stroke, { rx });
  const circle = (r: number, fill: string, stroke = C.line, cx = 0, cy = 0, extra: object = {}) => (
    <circle cx={cx} cy={cy} r={Math.max(0, r)} fill={fill} stroke={stroke} strokeWidth={SW} {...extra} />
  );
  const dots = (n: number, y: number, r: number, fill: string, inset = 0.12) =>
    Array.from({ length: n }, (_, i) => {
      const x = -hw + w * inset + (i * w * (1 - 2 * inset)) / Math.max(1, n - 1);
      return <circle key={i} cx={n === 1 ? 0 : x} cy={y} r={r} fill={fill} stroke={C.line} strokeWidth={0.7} />;
    });

  switch (type) {
    case 'column':
      return rect(-hw, -hd, w, d, palette.wall2d, palette.wall2d);
    case 'round-column':
      return <ellipse rx={hw} ry={hd} fill={palette.wall2d} />;
    case 'stairs': {
      const n = steps ?? Math.max(2, repeatCount(d / (0.28 * scale)));
      return (
        <g>
          {body(C.paper, C.line, 0)}
          {Array.from({ length: n - 1 }, (_, i) => {
            const y = -hd + ((i + 1) * d) / n;
            return <line key={i} x1={-hw} x2={hw} y1={y} y2={y} stroke={C.soft} strokeWidth={0.9} />;
          })}
          <line x1={0} x2={0} y1={hd - 4} y2={-hd + 8} stroke={palette.accent} strokeWidth={1.6} />
          <path d={`M ${-5} ${-hd + 14} L 0 ${-hd + 6} L 5 ${-hd + 14}`} fill="none" stroke={palette.accent} strokeWidth={1.6} />
        </g>
      );
    }
    case 'chair':
      return (
        <g>
          {rect(-hw, -hd + d * 0.12, w, d * 0.88, C.fabric, C.line, { rx: Math.min(w, d) * 0.15 })}
          {rect(-hw, -hd, w, d * 0.2, C.walnut, C.line, { rx: d * 0.06 })}
        </g>
      );
    case 'bistro-chair': {
      const r = Math.min(hw, hd) * 0.92;
      return (
        <g>
          {circle(r, C.leather, C.line, 0, hd * 0.08)}
          <path d={`M ${-r} ${-hd * 0.05} A ${r} ${r} 0 0 1 ${r} ${-hd * 0.05}`} fill="none" stroke={C.dark} strokeWidth={Math.max(2, m(0.03))} />
        </g>
      );
    }
    case 'stool':
      return (
        <g>
          {circle(Math.min(hw, hd), C.walnut)}
          {circle(Math.min(hw, hd) * 0.62, 'none', C.brass)}
        </g>
      );
    case 'bench':
    case 'armchair':
    case 'sofa': {
      const [fill, dark] =
        type === 'bench' ? [C.leather, C.leatherDark] : type === 'armchair' ? [C.velvet, C.velvetDark] : [C.fabric, C.fabricDark];
      const arm = type === 'bench' ? 0 : Math.min(m(0.16), w * 0.14);
      const back = d * 0.24;
      const inner = w - 2 * arm;
      const cushions = Math.min(8, repeatCount(inner / m(0.7)));
      return (
        <g>
          {body(fill, C.line, Math.min(w, d) * 0.12)}
          {rect(-hw, -hd, w, back, dark, C.line, { rx: back * 0.4 })}
          {arm > 0 && rect(-hw, -hd, arm, d, dark, C.line, { rx: arm * 0.4 })}
          {arm > 0 && rect(hw - arm, -hd, arm, d, dark, C.line, { rx: arm * 0.4 })}
          {Array.from({ length: cushions - 1 }, (_, i) => {
            const x = -hw + arm + ((i + 1) * inner) / cushions;
            return <line key={i} x1={x} x2={x} y1={-hd + back} y2={hd - 2} stroke={C.line} strokeWidth={0.8} />;
          })}
        </g>
      );
    }
    case 'table-round':
      return (
        <g>
          <ellipse rx={hw} ry={hd} fill={C.marble} stroke={C.line} strokeWidth={SW} />
          <ellipse rx={hw * 0.3} ry={hd * 0.3} fill="none" stroke={C.soft} strokeWidth={0.8} strokeDasharray="2 2" />
        </g>
      );
    case 'table-square':
    case 'table-long':
      return (
        <g>
          {body(C.wood, C.line, 3)}
          {rect(-hw + 4, -hd + 4, w - 8, d - 8, 'none', C.walnut, { strokeWidth: 0.7 })}
        </g>
      );
    case 'cafe-counter': {
      const bodyD = Math.min(d, m(0.55));
      const work = d - bodyD;
      const flutes = repeatCount(w / m(0.12));
      return (
        <g>
          {work > 2 && rect(-hw, -hd, w, work, C.steel, C.steelLine)}
          {rect(-hw, -hd + work, w, bodyD, C.walnut)}
          {rect(-hw - 2, -hd + work - 1, w + 4, bodyD * 0.82, C.marble)}
          {Array.from({ length: flutes - 1 }, (_, i) => {
            const x = -hw + ((i + 1) * w) / flutes;
            return <line key={i} x1={x} x2={x} y1={hd - bodyD * 0.16} y2={hd} stroke={C.line} strokeWidth={0.6} />;
          })}
          <line x1={-hw + 6} x2={hw - 6} y1={hd + m(0.12)} y2={hd + m(0.12)} stroke={C.brass} strokeWidth={2} />
        </g>
      );
    }
    case 'base-cabinet':
      return (
        <g>
          {body(C.walnut, C.line, 2)}
          {rect(-hw + 4, -hd + 4, w - 8, d - 8, C.wood, C.soft, { strokeWidth: 0.7 })}
          {Array.from({ length: Math.min(12, Math.max(1, Math.round(w / m(0.45)))) - 1 }, (_, i) => {
            const bays = Math.min(12, Math.max(1, Math.round(w / m(0.45))));
            const x = -hw + ((i + 1) * w) / bays;
            return <line key={i} x1={x} x2={x} y1={hd * 0.1} y2={hd - 4} stroke={C.line} strokeWidth={0.9} />;
          })}
        </g>
      );
    case 'counter':
    case 'sideboard':
      return (
        <g>
          {body(C.walnut, C.line, 2)}
          {rect(-hw + 3, -hd + 3, w - 6, d - 6, C.marble, C.soft, { strokeWidth: 0.7 })}
        </g>
      );
    case 'back-bar':
      return (
        <g>
          {body(C.walnut, C.line, 2)}
          {rect(-hw, -hd, w, d * 0.14, '#2f4f46')}
          {dots(repeatCount(w / m(0.14)), -hd + d * 0.45, Math.max(1.5, m(0.035)), '#4f7d4a', 0.06)}
        </g>
      );
    case 'pastry-vitrine':
      return (
        <g>
          {body(C.walnut, C.line, 2)}
          {rect(-hw + 3, -hd + d * 0.12, w - 6, d * 0.72, C.glass, C.glassLine)}
          {dots(repeatCount(w / m(0.24)), 0, Math.max(2, m(0.075)), '#e8b4b8')}
        </g>
      );
    case 'display-vitrine':
    case 'glass-cabinet':
      return (
        <g>
          {body(C.glass, C.glassLine, 1)}
          <line x1={-hw} y1={-hd} x2={hw} y2={hd} stroke={C.glassLine} strokeWidth={0.7} />
          <line x1={hw} y1={-hd} x2={-hw} y2={hd} stroke={C.glassLine} strokeWidth={0.7} />
          {[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sy]) => (
            <rect key={`${sx}${sy}`} x={sx! * hw - 2.5} y={sy! * hd - 2.5} width={5} height={5} fill={C.brass} />
          ))}
        </g>
      );
    case 'drinks-fridge':
      return (
        <g>
          {body(C.dark, C.line, 2)}
          {rect(-hw + 3, hd - Math.max(4, d * 0.12), w - 6, Math.max(3, d * 0.08), C.glass, C.glassLine)}
          {dots(repeatCount(w / m(0.12)), -hd + d * 0.45, Math.max(1.5, m(0.035)), C.led)}
        </g>
      );
    case 'espresso-machine': {
      const groups = w > m(0.6) ? 3 : 2;
      return (
        <g>
          {body(C.steel, C.steelLine, 4)}
          {dots(groups, hd - d * 0.25, Math.max(2, m(0.045)), C.dark, 0.22)}
        </g>
      );
    }
    case 'coffee-grinder':
      return (
        <g>
          {body(C.dark, C.line, 3)}
          <circle cx={0} cy={-d * 0.1} r={Math.min(w, d) * 0.32} fill={C.steel} stroke={C.steelLine} strokeWidth={0.8} />
        </g>
      );
    case 'blender':
      return (
        <g>
          {body(C.dark, C.line, 3)}
          <circle cx={0} cy={0} r={Math.min(w, d) * 0.36} fill={C.glass} stroke={C.glassLine} strokeWidth={0.8} />
        </g>
      );
    case 'teapot':
      return (
        <g>
          <circle cx={0} cy={0} r={Math.min(w, d) * 0.46} fill={C.steel} stroke={C.steelLine} strokeWidth={0.8} />
          {rect(hw - w * 0.2, -d * 0.06, w * 0.2, d * 0.12, C.steel, C.steelLine)}
          {rect(-hw, -d * 0.1, w * 0.14, d * 0.2, C.steel, C.steelLine)}
        </g>
      );
    case 'sofa-u': {
      const arm = Math.min(m(0.85), w * 0.27);
      const back = Math.min(m(0.28), d * 0.2);
      return (
        <g>
          {rect(-hw, -hd, w, Math.min(d, back + m(0.66)), C.fabric, C.line, { rx: 6 })}
          {rect(-hw, -hd, arm, d, C.fabric, C.line, { rx: 6 })}
          {rect(hw - arm, -hd, arm, d, C.fabric, C.line, { rx: 6 })}
          {rect(-hw, -hd, w, back, C.fabricDark, C.line, { rx: 6 })}
        </g>
      );
    }
    case 'tea-station':
      return (
        <g>
          {body(C.steel, C.steelLine, 3)}
          {circle(Math.min(w, d) * 0.28, C.brass, C.line, -w * 0.2, 0)}
          {circle(Math.min(w, d) * 0.16, C.steel, C.steelLine, w * 0.25, 0)}
        </g>
      );
    case 'pos':
      return (
        <g>
          {body(C.dark, C.line, 2)}
          {rect(-hw + 2, -hd + 2, w - 4, d * 0.35, '#3b6a8a', C.line, { strokeWidth: 0.6 })}
        </g>
      );
    case 'glass-washer':
      return (
        <g>
          {body(C.steel, C.steelLine, 2)}
          {Array.from({ length: 3 }, (_, i) => (
            <g key={i}>
              <line x1={-hw + ((i + 1) * w) / 4} x2={-hw + ((i + 1) * w) / 4} y1={-hd + 4} y2={hd - 4} stroke={C.steelLine} strokeWidth={0.6} />
              <line y1={-hd + ((i + 1) * d) / 4} y2={-hd + ((i + 1) * d) / 4} x1={-hw + 4} x2={hw - 4} stroke={C.steelLine} strokeWidth={0.6} />
            </g>
          ))}
        </g>
      );
    case 'fridge':
      return (
        <g>
          {body(C.steel, C.steelLine, 2)}
          <line x1={-hw} y1={-hd} x2={hw} y2={hd} stroke={C.steelLine} strokeWidth={0.8} />
          <line x1={hw} y1={-hd} x2={-hw} y2={hd} stroke={C.steelLine} strokeWidth={0.8} />
          <line x1={-hw * 0.6} x2={hw * 0.6} y1={hd + 3} y2={hd + 3} stroke={C.steelLine} strokeWidth={2} />
        </g>
      );
    case 'sink':
      return (
        <g>
          {body(C.steel, C.steelLine, 2)}
          {rect(-hw * 0.1, -hd + d * 0.2, w * 0.45, d * 0.6, '#c6ced4', C.steelLine, { rx: 4 })}
          {circle(2, C.steelLine, C.steelLine, w * 0.125, 0)}
          {circle(2.5, C.dark, C.dark, w * 0.125, -hd + d * 0.12)}
        </g>
      );
    case 'toilet': {
      const tank = d * 0.28;
      return (
        <g>
          {rect(-hw, -hd, w, tank, C.paper, C.line, { rx: 3 })}
          <ellipse cx={0} cy={-hd + tank + (d - tank) / 2} rx={hw * 0.92} ry={(d - tank) / 2} fill={C.paper} stroke={C.line} strokeWidth={SW} />
          <ellipse cx={0} cy={-hd + tank + (d - tank) * 0.55} rx={hw * 0.55} ry={(d - tank) * 0.3} fill="#e6edf0" stroke={C.soft} strokeWidth={0.8} />
        </g>
      );
    }
    case 'washbasin':
      return (
        <g>
          {body(C.paper, C.line, Math.min(w, d) * 0.25)}
          <ellipse cx={0} cy={d * 0.05} rx={hw * 0.75} ry={hd * 0.62} fill="#e6edf0" stroke={C.soft} strokeWidth={0.8} />
          {circle(2.5, C.steelLine, C.steelLine, 0, -hd + d * 0.14)}
        </g>
      );
    case 'urinal':
      return (
        <g>
          {body(C.paper, C.line, Math.min(w, d) * 0.4)}
          <ellipse cx={0} cy={d * 0.1} rx={hw * 0.6} ry={hd * 0.5} fill="#e6edf0" stroke={C.soft} strokeWidth={0.8} />
        </g>
      );
    case 'mirror':
      return rect(-hw, -hd, w, Math.max(d, 3), C.glass, C.glassLine);
    case 'hand-dryer':
      return (
        <g>
          {body(C.paper, C.line, 3)}
          {rect(-hw * 0.5, hd * 0.2, w * 0.5, d * 0.25, C.dark, C.dark)}
        </g>
      );
    case 'water-softener':
      return (
        <g>
          {circle(Math.min(hw, hd), '#cfe0ec', C.steelLine)}
          {circle(Math.min(hw, hd) * 0.55, '#5d86a6', C.steelLine)}
        </g>
      );
    case 'shelf':
      return (
        <g>
          {body(C.wood, C.line, 1)}
          {Array.from({ length: repeatCount(w / m(0.25)) }, (_, i) => {
            const x = -hw + (i + 0.5) * (w / repeatCount(w / m(0.25)));
            return <line key={i} x1={x - d * 0.4} x2={x + d * 0.4} y1={hd - 2} y2={-hd + 2} stroke={C.walnut} strokeWidth={0.7} />;
          })}
        </g>
      );
    case 'tv':
      return (
        <g>
          <path d={`M ${-hw * 0.9} ${hd} L ${-hw * 1.6} ${hd + m(1.6)} L ${hw * 1.6} ${hd + m(1.6)} L ${hw * 0.9} ${hd} Z`} fill="#3b6a8a" opacity={0.08} />
          {rect(-hw, -hd, w, Math.max(4, d), C.dark, C.line, { rx: 1 })}
        </g>
      );
    case 'tv-stand':
      return (
        <g>
          <path d={`M ${-hw * 0.9} ${m(0.03)} L ${-hw * 1.6} ${m(1.63)} L ${hw * 1.6} ${m(1.63)} L ${hw * 0.9} ${m(0.03)} Z`} fill="#3b6a8a" opacity={0.08} />
          {rect(-m(0.35), -hd, m(0.7), d, '#3a3d40', C.line, { rx: 2 })}
          {rect(-hw, -m(0.03), w, Math.max(4, m(0.06)), C.dark, C.line, { rx: 1 })}
        </g>
      );
    case 'neon-sign':
      return rect(-hw, -hd, w, Math.max(4, d), '#e0447a', C.line, { rx: 1 });
    case 'menu-board':
      return rect(-hw, -hd, w, Math.max(4, d), '#1f2523', C.line, { rx: 1 });
    case 'ac-unit':
      return (
        <g>
          {body(C.paper, C.steelLine, 3)}
          {[0.3, 0.55, 0.8].map((t) => (
            <line key={t} x1={-hw + 4} x2={hw - 4} y1={-hd + d * t} y2={-hd + d * t} stroke={C.steelLine} strokeWidth={0.6} />
          ))}
          <path d={`M 0 ${hd + 2} l 0 ${m(0.35)} m -4 -5 l 4 5 l 4 -5`} fill="none" stroke="#4d8ba0" strokeWidth={1.2} />
        </g>
      );
    case 'security-camera':
    case 'cctv':
      return (
        <g>
          <path d={`M 0 ${hd} L ${-m(0.8)} ${hd + m(2)} L ${m(0.8)} ${hd + m(2)} Z`} fill="#c2673f" opacity={0.08} />
          {body(C.paper, C.line, 2)}
          {circle(Math.max(1.5, Math.min(hw, hd) * 0.5), C.dark, C.dark, 0, hd * 0.4)}
        </g>
      );
    case 'pendant-lamp': {
      const r = Math.min(hw, hd);
      return (
        <g>
          {circle(r, C.led, C.line, 0, 0, { fillOpacity: 0.6, strokeDasharray: '3 2' })}
          <line x1={-r * 0.7} y1={-r * 0.7} x2={r * 0.7} y2={r * 0.7} stroke={C.line} strokeWidth={0.9} />
          <line x1={r * 0.7} y1={-r * 0.7} x2={-r * 0.7} y2={r * 0.7} stroke={C.line} strokeWidth={0.9} />
        </g>
      );
    }
    case 'bed':
      return (
        <g>
          {body(C.paper)}
          {rect(-hw + w * 0.08, -hd + d * 0.05, w * 0.38, d * 0.14, '#eee6da', C.line, { rx: 3 })}
          {rect(w * 0.04, -hd + d * 0.05, w * 0.38, d * 0.14, '#eee6da', C.line, { rx: 3 })}
          {rect(-hw, -hd + d * 0.3, w, d * 0.7, '#dfe8ef')}
        </g>
      );
    case 'plant':
    case 'olive-tree':
    case 'topiary':
    case 'palm-planter':
    case 'tree': {
      const r = Math.min(hw, hd);
      const lobes = 7;
      return (
        <g>
          {Array.from({ length: lobes }, (_, i) => {
            const a = (i / lobes) * Math.PI * 2;
            return <circle key={i} cx={Math.cos(a) * r * 0.5} cy={Math.sin(a) * r * 0.5} r={r * 0.5} fill={i % 2 ? C.green : '#93b974'} stroke={C.greenDark} strokeWidth={0.8} />;
          })}
          {circle(r * 0.22, '#c2673f', C.greenDark)}
        </g>
      );
    }
    case 'rug':
      return (
        <g>
          {body('#e8c7a4', C.soft, 0)}
          {rect(-hw + w * 0.1, -hd + d * 0.15, w * 0.8, d * 0.7, '#f3e6d2', '#b5603b', { strokeWidth: 0.8 })}
          <rect x={-hw - 3} y={-hd} width={w + 6} height={d} fill="none" stroke={C.soft} strokeWidth={0.8} strokeDasharray="1 2" />
        </g>
      );
    case 'person-seated':
    case 'person-waiter':
    case 'person-barista':
    case 'person-dishwasher': {
      // Seen from above: shoulders, a head, and for a seated guest the thighs in front.
      const staff = type !== 'person-seated';
      const coat = staff ? '#e0a47a' : '#9db4c9';
      const sw = Math.min(w, m(0.46));
      return (
        <g>
          {!staff && rect(-sw * 0.38, hd * 0.05, sw * 0.76, hd * 0.8, '#7f93a6', C.line, { rx: 3 })}
          <ellipse cx={0} cy={0} rx={sw / 2} ry={Math.min(d, m(0.22)) / 2 + 1} fill={coat} stroke={C.line} strokeWidth={SW} />
          {circle(Math.min(w, d) * 0.19, '#e8c3a0', C.line, 0, hd * 0.05)}
        </g>
      );
    }
    case 'downlight':
      return (
        <g>
          {circle(Math.min(hw, hd), '#fff3d6', C.line)}
          {circle(Math.min(hw, hd) * 0.55, C.led, C.line, 0, 0, { fillOpacity: 0.9 })}
        </g>
      );
    case 'wall-sconce':
      return (
        <g>
          {rect(-hw, -hd, w, d, C.brass)}
          {circle(Math.min(hw, hd) * 0.55, C.led, C.line, 0, hd * 0.6)}
        </g>
      );
    case 'coffered-ceiling': {
      // Ceiling plan: dashed outline with the coffer grid, kept faint so the floor below stays readable.
      const nx = cofferCells(w / scale);
      const nz = cofferCells(d / scale);
      return (
        <g pointerEvents="none">
          {rect(-hw, -hd, w, d, 'none', C.led, { strokeDasharray: '10 5', strokeWidth: 1.4 })}
          {Array.from({ length: nx - 1 }, (_, i) => (
            <line key={`x${i}`} x1={-hw + ((i + 1) * w) / nx} y1={-hd} x2={-hw + ((i + 1) * w) / nx} y2={hd} stroke={C.led} strokeWidth={0.7} opacity={0.55} />
          ))}
          {Array.from({ length: nz - 1 }, (_, j) => (
            <line key={`z${j}`} x1={-hw} y1={-hd + ((j + 1) * d) / nz} x2={hw} y2={-hd + ((j + 1) * d) / nz} stroke={C.led} strokeWidth={0.7} opacity={0.55} />
          ))}
        </g>
      );
    }
    case 'platform':
      return (
        <g>
          {body('#e6dfd3', C.line, 1)}
          {rect(-hw + 2, -hd + 2, w - 4, d - 4, 'none', C.soft, { strokeWidth: 0.8 })}
        </g>
      );
    case 'block':
      // A sketched footprint: solid fill with an inset dashed outline, like an extruded profile.
      return (
        <g>
          {body('#ddd5c9', C.line, 1)}
          {rect(-hw + 3, -hd + 3, w - 6, d - 6, 'none', C.soft, { strokeDasharray: '4 3', strokeWidth: 0.8 })}
        </g>
      );
    default:
      return body(C.paper);
  }
}

export function itemName(type: string): string {
  return catalogEntry(type)?.name ?? type;
}
