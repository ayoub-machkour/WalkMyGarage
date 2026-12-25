import { openingFrame } from '../../geometry/wallPieces';
import { add, scale } from '../../geometry/vec';
import type { Id, Opening, Plan, Vec2 } from '../../model/types';
import { palette } from '../../ui/theme';
import { toScreen, type Viewport } from '../viewport';
import { points } from './svg';

interface Props {
  vp: Viewport;
  plan: Plan;
  selected: Id | null;
}

function corners(c: Vec2, dir: Vec2, normal: Vec2, halfW: number, halfT: number): Vec2[] {
  const along = scale(dir, halfW);
  const across = scale(normal, halfT);
  return [
    add(add(c, scale(along, -1)), across),
    add(add(c, along), across),
    add(add(c, along), scale(across, -1)),
    add(add(c, scale(along, -1)), scale(across, -1)),
  ];
}

function DoorSymbol({ vp, plan, o, color }: { vp: Viewport; plan: Plan; o: Opening; color: string }) {
  const { center, dir, normal, thickness } = openingFrame(plan, o);
  const side = o.flip ? -1 : 1;
  const hinge = add(add(center, scale(dir, -o.width / 2)), scale(normal, (side * thickness) / 2));
  const arc: Vec2[] = [];
  for (let i = 0; i <= 16; i++) {
    const a = (i / 16) * (Math.PI / 2);
    arc.push(add(hinge, add(scale(dir, Math.cos(a) * o.width), scale(normal, side * Math.sin(a) * o.width))));
  }
  const open = arc[arc.length - 1]!;
  const h = toScreen(vp, hinge);
  const e = toScreen(vp, open);
  return (
    <g>
      <polygon points={points(vp, corners(center, dir, normal, o.width / 2, thickness / 2))} fill={palette.canvas} />
      <line x1={h.x} y1={h.y} x2={e.x} y2={e.y} stroke={color} strokeWidth={2} />
      <polyline points={points(vp, arc)} fill="none" stroke={color} strokeWidth={1} strokeDasharray="4 3" />
    </g>
  );
}

function WindowSymbol({ vp, plan, o, color }: { vp: Viewport; plan: Plan; o: Opening; color: string }) {
  const { center, dir, normal, thickness } = openingFrame(plan, o);
  const frame = corners(center, dir, normal, o.width / 2, thickness / 2);
  const glass = corners(center, dir, normal, o.width / 2, thickness / 8);
  return (
    <g>
      <polygon points={points(vp, frame)} fill={palette.canvas} stroke={color} strokeWidth={1.2} />
      <polygon points={points(vp, glass)} fill={palette.glass} stroke={color} strokeWidth={0.8} />
    </g>
  );
}

/** Plan symbol for a roller shutter: an open gap with a dashed curtain line on its face. */
function ShutterSymbol({ vp, plan, o, color }: { vp: Viewport; plan: Plan; o: Opening; color: string }) {
  const { center, dir, normal, thickness } = openingFrame(plan, o);
  const face = scale(normal, ((o.flip ? -1 : 1) * thickness) / 2);
  const a = toScreen(vp, add(add(center, scale(dir, -o.width / 2)), face));
  const b = toScreen(vp, add(add(center, scale(dir, o.width / 2)), face));
  return (
    <g>
      <polygon points={points(vp, corners(center, dir, normal, o.width / 2, thickness / 2))} fill={palette.canvas} />
      <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={color} strokeWidth={o.closed ? 4 : 2} strokeDasharray={o.closed ? undefined : '8 4'} />
    </g>
  );
}

export function OpeningsLayer({ vp, plan, selected }: Props) {
  return (
    <g>
      {Object.values(plan.openings).map((o) => {
        const color = o.id === selected ? palette.accent : palette.wall2d;
        if (o.kind === 'door') return <DoorSymbol key={o.id} vp={vp} plan={plan} o={o} color={color} />;
        if (o.kind === 'shutter') return <ShutterSymbol key={o.id} vp={vp} plan={plan} o={o} color={color} />;
        return <WindowSymbol key={o.id} vp={vp} plan={plan} o={o} color={color} />;
      })}
    </g>
  );
}
