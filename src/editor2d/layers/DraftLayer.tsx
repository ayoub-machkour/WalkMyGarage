import type { SnapKind } from '../../geometry/snap';
import { add, distance, normalize, perp, scale, sub } from '../../geometry/vec';
import { OPENING_DEFAULTS } from '../../model/defaults';
import { STUB_MARGIN, stubLength } from '../../model/freeOpening';
import { wallDirection } from '../../model/queries';
import type { Plan, Vec2 } from '../../model/types';
import type { Tool } from '../../store/planStore';
import { palette } from '../../ui/theme';
import { toScreen, type Viewport } from '../viewport';
import { fmt, points, readableAngle } from './svg';

interface Props {
  vp: Viewport;
  plan: Plan;
  tool: Tool;
  chainStart: Vec2 | null;
  cursor: Vec2 | null;
  snapKind: SnapKind;
  typed: string;
  ghost: { wallId: string; offset: number } | null;
  looseGhost: Vec2 | null;
  calibration: Vec2[];
}

function SnapMarker({ at, kind }: { at: Vec2; kind: SnapKind }) {
  if (kind === 'node') return <circle cx={at.x} cy={at.y} r={7} fill="none" stroke={palette.accent} strokeWidth={2} />;
  if (kind === 'wall') return <rect x={at.x - 5} y={at.y - 5} width={10} height={10} fill="none" stroke={palette.accent} strokeWidth={2} />;
  return (
    <g stroke={palette.accent} strokeWidth={1.5}>
      <line x1={at.x - 6} y1={at.y} x2={at.x + 6} y2={at.y} />
      <line x1={at.x} y1={at.y - 6} x2={at.x} y2={at.y + 6} />
    </g>
  );
}

function WallDraft({ vp, plan, start, end, typed }: { vp: Viewport; plan: Plan; start: Vec2; end: Vec2; typed: string }) {
  const len = distance(start, end);
  if (len < 1e-6) return null;
  const dir = normalize(sub(end, start));
  const half = scale(perp(dir), plan.settings.defaultWallThickness / 2);
  const poly = [add(start, half), add(end, half), sub(end, half), sub(start, half)];
  const s = toScreen(vp, start);
  const e = toScreen(vp, end);
  const mid = { x: (s.x + e.x) / 2, y: (s.y + e.y) / 2 };
  const n = perp(dir);
  const label = { x: mid.x - n.x * 22, y: mid.y - n.y * 22 };
  const degrees = Math.round((-Math.atan2(dir.y, dir.x) * 180) / Math.PI + 360) % 360;
  return (
    <g>
      <polygon points={points(vp, poly)} fill={palette.accent} fillOpacity={0.25} stroke={palette.accent} strokeWidth={1} />
      <g transform={`rotate(${readableAngle(dir)} ${label.x} ${label.y})`}>
        <text className="draft-label" x={label.x} y={label.y} textAnchor="middle" dominantBaseline="middle">
          {typed ? `${typed} m` : `${fmt(len)}  ${degrees}°`}
        </text>
      </g>
    </g>
  );
}

function RectDraft({ vp, start, end, typed }: { vp: Viewport; start: Vec2; end: Vec2; typed: string }) {
  const corners: Vec2[] = [start, { x: end.x, y: start.y }, end, { x: start.x, y: end.y }];
  const top = toScreen(vp, { x: (start.x + end.x) / 2, y: Math.min(start.y, end.y) });
  const side = toScreen(vp, { x: Math.max(start.x, end.x), y: (start.y + end.y) / 2 });
  return (
    <g>
      <polygon points={points(vp, corners)} fill={palette.accent} fillOpacity={0.08} stroke={palette.accent} strokeWidth={2} strokeDasharray="6 4" />
      {typed ? (
        <text className="draft-label" x={top.x} y={top.y - 12} textAnchor="middle">{typed}</text>
      ) : (
        <>
          <text className="draft-label" x={top.x} y={top.y - 12} textAnchor="middle">{fmt(Math.abs(end.x - start.x))}</text>
          <text className="draft-label" x={side.x + 12} y={side.y} dominantBaseline="middle">{fmt(Math.abs(end.y - start.y))}</text>
        </>
      )}
    </g>
  );
}

function OpeningGhost({ vp, plan, tool, ghost }: { vp: Viewport; plan: Plan; tool: Tool; ghost: NonNullable<Props['ghost']> }) {
  const wall = plan.walls[ghost.wallId];
  if (!wall) return null;
  const width = OPENING_DEFAULTS[tool === 'door' || tool === 'window' || tool === 'shutter' ? tool : 'door'].width;
  const dir = wallDirection(plan, wall);
  const center = add(plan.nodes[wall.a]!, scale(dir, ghost.offset));
  const along = scale(dir, width / 2);
  const across = scale(perp(dir), wall.thickness / 2 + 0.03);
  const poly = [add(sub(center, along), across), add(add(center, along), across), sub(add(center, along), across), sub(sub(center, along), across)];
  return <polygon points={points(vp, poly)} fill={palette.accent} fillOpacity={0.35} stroke={palette.accent} strokeWidth={1.5} />;
}

/** The short wall and opening a door, window or garage door would bring where there is no wall. */
function LooseGhost({ vp, plan, tool, at }: { vp: Viewport; plan: Plan; tool: 'door' | 'window' | 'shutter'; at: Vec2 }) {
  const half = stubLength(tool) / 2;
  const t = plan.settings.defaultWallThickness / 2;
  const open = OPENING_DEFAULTS[tool].width / 2;
  const box = (x0: number, x1: number) => [{ x: at.x + x0, y: at.y - t }, { x: at.x + x1, y: at.y - t }, { x: at.x + x1, y: at.y + t }, { x: at.x + x0, y: at.y + t }];
  return (
    <g>
      <polygon points={points(vp, box(-half, half))} fill={palette.accent} fillOpacity={0.12} stroke={palette.accent} strokeWidth={1} strokeDasharray="4 3" />
      <polygon points={points(vp, box(-open, open).map((p) => ({ x: p.x, y: p.y + Math.sign(at.y - p.y) * 0.03 })))} fill={palette.accent} fillOpacity={0.35} stroke={palette.accent} strokeWidth={1.5} />
      <title>{`${STUB_MARGIN} m of wall on each side`}</title>
    </g>
  );
}

export function DraftLayer({ vp, plan, tool, chainStart, cursor, snapKind, typed, ghost, looseGhost, calibration }: Props) {
  const cursorScreen = cursor ? toScreen(vp, cursor) : null;
  return (
    <g pointerEvents="none">
      {tool === 'wall' && chainStart && cursor && <WallDraft vp={vp} plan={plan} start={chainStart} end={cursor} typed={typed} />}
      {(tool === 'rect' || tool === 'block' || tool === 'tables') && chainStart && cursor && <RectDraft vp={vp} start={chainStart} end={cursor} typed={typed} />}
      {(tool === 'wall' || tool === 'rect' || tool === 'block' || tool === 'tables') && cursorScreen && <SnapMarker at={cursorScreen} kind={snapKind} />}
      {(tool === 'door' || tool === 'window' || tool === 'shutter') && ghost && <OpeningGhost vp={vp} plan={plan} tool={tool} ghost={ghost} />}
      {(tool === 'door' || tool === 'window' || tool === 'shutter') && !ghost && looseGhost && <LooseGhost vp={vp} plan={plan} tool={tool} at={looseGhost} />}
      {tool === 'calibrate' &&
        calibration.map((p, i) => {
          const s = toScreen(vp, p);
          return <circle key={i} cx={s.x} cy={s.y} r={5} fill={palette.dimension} />;
        })}
      {tool === 'calibrate' && calibration.length === 2 && (
        <line
          {...{ x1: toScreen(vp, calibration[0]!).x, y1: toScreen(vp, calibration[0]!).y }}
          {...{ x2: toScreen(vp, calibration[1]!).x, y2: toScreen(vp, calibration[1]!).y }}
          stroke={palette.dimension}
          strokeWidth={2}
          strokeDasharray="6 4"
        />
      )}
    </g>
  );
}
