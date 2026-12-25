import { VIEW_HALF_ANGLE, type TvCoverage } from '../../geometry/tvView';
import type { Vec2 } from '../../model/types';
import { toScreen, type Viewport } from '../viewport';

const SEES = '#2e9e5b';
const BLIND = '#d64545';
const ZONE = '#3d7bd9';

const rotate = (v: Vec2, a: number): Vec2 => ({
  x: v.x * Math.cos(a) - v.y * Math.sin(a),
  y: v.x * Math.sin(a) + v.y * Math.cos(a),
});

/** Fan-shaped viewing zone in front of a screen, as an SVG path. */
function zonePath(vp: Viewport, at: Vec2, facing: Vec2, reach: number): string {
  const c = toScreen(vp, at);
  const edge = (a: number) => {
    const d = rotate(facing, a);
    return toScreen(vp, { x: at.x + d.x * reach, y: at.y + d.y * reach });
  };
  const p1 = edge(-VIEW_HALF_ANGLE);
  const p2 = edge(VIEW_HALF_ANGLE);
  const r = reach * vp.scale;
  return `M${c.x},${c.y} L${p1.x},${p1.y} A${r},${r} 0 0 1 ${p2.x},${p2.y} Z`;
}

/** Each screen's viewing zone, and every seat marked by whether it can watch one. */
export function TvLayer({ vp, coverage }: { vp: Viewport; coverage: TvCoverage }) {
  return (
    <g className="tv-view" pointerEvents="none">
      {coverage.screens.map((s) => (
        <path key={s.id} d={zonePath(vp, s.at, s.facing, s.reach)} fill={ZONE} fillOpacity={0.1} stroke={ZONE} strokeOpacity={0.5} strokeDasharray="6 4" />
      ))}
      {coverage.seats.map((seat) => {
        const p = toScreen(vp, seat.at);
        return (
          <circle key={seat.id} data-seat={seat.screen ? 'sees' : 'blind'} cx={p.x} cy={p.y} r={5} fill={seat.screen ? SEES : BLIND} stroke="#fff" strokeWidth={1.5} />
        );
      })}
    </g>
  );
}

/** One line for the canvas: how many seats can watch a screen. */
export function tvSummary(coverage: TvCoverage): string {
  if (coverage.screens.length === 0) return 'TV view: add a Wall TV (Library, Tech) to see who can watch it.';
  const total = coverage.seats.length;
  const sees = coverage.seats.filter((s) => s.screen).length;
  return `TV view: ${sees} of ${total} seats can watch a screen`;
}
