import type { ThreeElements } from '@react-three/fiber';
import { openingFrame } from '../geometry/wallPieces';
import { OPENING_SURFACES } from '../model/defaults';
import { repeatCount } from '../model/limits';
import type { Opening, Plan } from '../model/types';
import { palette } from '../ui/theme';
import { useCut } from './cutaway';
import { SurfaceMaterial } from './materials/SurfaceMaterial';
import { SelectionOutline } from './SelectionOutline';
import { selectOnClick } from './selectOnClick';

/** Standard and glass materials that follow the cutaway view. */
function Std(props: ThreeElements['meshStandardMaterial']) {
  return <meshStandardMaterial {...props} clippingPlanes={useCut()} clipShadows />;
}

function Phys(props: ThreeElements['meshPhysicalMaterial']) {
  return <meshPhysicalMaterial {...props} clippingPlanes={useCut()} clipShadows />;
}

const FRAME = 0.05;
const LEAF = 0.04;

/** Position and yaw for a box aligned with the opening's wall (plan y maps to world z). */
function placement(plan: Plan, o: Opening) {
  const { center, dir, thickness } = openingFrame(plan, o);
  return { x: center.x, z: center.y, yaw: -Math.atan2(dir.y, dir.x), thickness };
}

/**
 * Door leaf hinged on the face it swings towards, open by `openAngle`.
 * Local frame: x runs along the wall, z is the wall normal (plan normal).
 */
function Door({ plan, o, selected }: { plan: Plan; o: Opening; selected: boolean }) {
  const { x, z, yaw, thickness } = placement(plan, o);
  const stub = plan.walls[o.wallId]?.stub === true;
  const along = o.hingeAtEnd ? -1 : 1;
  const side = o.flip ? -1 : 1;
  const leafWidth = o.width - 2 * FRAME;
  const leafHeight = o.height - FRAME;
  const angle = (o.openAngle * Math.PI) / 180;
  // Turn local x onto the open leaf direction: along·cos(a) on x, side·sin(a) on z.
  const turn = Math.atan2(-side * Math.sin(angle), along * Math.cos(angle));
  const pivot: [number, number, number] = [(-along * leafWidth) / 2, 0, side * (thickness / 2 - LEAF / 2)];
  return (
    <group position={[x, 0, z]} rotation={[0, yaw, 0]}>
      <group position={pivot} rotation={[0, turn, 0]}>
        <mesh position={[leafWidth / 2, leafHeight / 2, 0]} castShadow>
          <boxGeometry args={[leafWidth, leafHeight, LEAF]} />
          <SurfaceMaterial surface={o.surface ?? OPENING_SURFACES.door} highlight={selected} />
        </mesh>
        {[-1, 1].map((face) => (
          <mesh key={face} position={[leafWidth - 0.08, o.height / 2, face * (LEAF / 2 + 0.03)]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.011, 0.011, 0.13, 10]} />
            <Std color="#c3c7ca" metalness={0.8} roughness={0.3} />
          </mesh>
        ))}
      </group>
      {/* A door set on its own (no wall above) has no head and no far post to walk into: one post on the hinge side. */}
      {!stub && (
        <mesh position={[0, o.height - FRAME / 2, 0]}>
          <boxGeometry args={[o.width, FRAME, thickness + 0.01]} />
          <Std color={palette.plaster} />
        </mesh>
      )}
      {(stub ? [-along] : [-1, 1]).map((s) => (
        <mesh key={s} position={[(s * (o.width - FRAME)) / 2, o.height / 2, 0]}>
          <boxGeometry args={[FRAME, o.height, thickness + 0.01]} />
          <Std color={palette.plaster} />
        </mesh>
      ))}
    </group>
  );
}

function Window({ plan, o, selected }: { plan: Plan; o: Opening; selected: boolean }) {
  const { x, z, yaw, thickness } = placement(plan, o);
  const frame = <SurfaceMaterial surface={o.surface ?? OPENING_SURFACES.window} highlight={selected} />;
  const cy = o.sill + o.height / 2;
  return (
    <group position={[x, 0, z]} rotation={[0, yaw, 0]}>
      <mesh position={[0, cy, 0]}>
        <boxGeometry args={[o.width - 2 * FRAME, o.height - 2 * FRAME, 0.012]} />
        <Phys color={palette.glass} transparent opacity={0.35} roughness={0.05} metalness={0.1} />
      </mesh>
      {[o.sill + FRAME / 2, o.sill + o.height - FRAME / 2].map((y) => (
        <mesh key={y} position={[0, y, 0]}>
          <boxGeometry args={[o.width, FRAME, thickness * 0.6]} />
          {frame}
        </mesh>
      ))}
      {[-1, 1].map((side) => (
        <mesh key={side} position={[(side * (o.width - FRAME)) / 2, cy, 0]}>
          <boxGeometry args={[FRAME, o.height, thickness * 0.6]} />
          {frame}
        </mesh>
      ))}
      {/* Exterior sill ledge */}
      <mesh position={[0, o.sill - 0.02, 0]}>
        <boxGeometry args={[o.width + 0.1, 0.04, thickness + 0.06]} />
        <Std color={palette.plaster} />
      </mesh>
    </group>
  );
}

const SLAT = 0.1;

/** Glazing behind a shutter: fixed pane, or a pair of glass doors with a mullion. */
function Storefront({ o }: { o: Opening }) {
  const cy = o.sill + o.height / 2;
  const frame = { color: '#4e5458', metalness: 0.5, roughness: 0.4 } as const;
  return (
    <group>
      <mesh position={[0, cy, 0]}>
        <boxGeometry args={[o.width - 0.08, o.height - 0.08, 0.012]} />
        <Phys color={palette.glass} transparent opacity={0.3} roughness={0.05} metalness={0.1} />
      </mesh>
      {[o.sill + 0.03, o.sill + o.height - 0.03].map((y) => (
        <mesh key={y} position={[0, y, 0]}>
          <boxGeometry args={[o.width, 0.06, 0.06]} />
          <Std {...frame} />
        </mesh>
      ))}
      {[-1, 1, ...(o.infill === 'door' ? [0] : [])].map((s) => (
        <mesh key={s} position={[(s * (o.width - 0.06)) / 2, cy, 0]}>
          <boxGeometry args={[0.06, o.height, 0.06]} />
          <Std {...frame} />
        </mesh>
      ))}
      {o.infill === 'door' && (
        <>
          <mesh position={[0, Math.min(2.4, o.height - 0.1), 0]}>
            <boxGeometry args={[o.width, 0.05, 0.06]} />
            <Std {...frame} />
          </mesh>
          {[-1, 1].map((s) => (
            <mesh key={`h${s}`} position={[s * 0.12, o.sill + 1.05, 0.05]}>
              <boxGeometry args={[0.025, 0.5, 0.025]} />
              <Std color="#c3c7ca" metalness={0.7} roughness={0.3} />
            </mesh>
          ))}
        </>
      )}
    </group>
  );
}

/** Motorised roller shutter: ribbed curtain when closed, roller box and rails always. */
function Shutter({ plan, o, selected }: { plan: Plan; o: Opening; selected: boolean }) {
  const { x, z, yaw, thickness } = placement(plan, o);
  const side = o.flip ? -1 : 1;
  const face = side * (thickness / 2 + 0.04);
  const head = o.sill + o.height;
  const slats = o.closed ? repeatCount(o.height / SLAT) : 0;
  const steel = <SurfaceMaterial surface={o.surface ?? OPENING_SURFACES.shutter} highlight={selected} />;
  return (
    <group position={[x, 0, z]} rotation={[0, yaw, 0]}>
      {Array.from({ length: slats }, (_, i) => (
        <mesh key={i} position={[0, o.sill + (i + 0.5) * (o.height / slats), face]} castShadow>
          <boxGeometry args={[o.width, (o.height / slats) * 0.9, 0.035]} />
          {steel}
        </mesh>
      ))}
      {/* Bottom bar shows under the box when the shutter is rolled up. */}
      <mesh position={[0, o.closed ? o.sill + 0.03 : head - 0.04, face]}>
        <boxGeometry args={[o.width, 0.06, 0.06]} />
        {steel}
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[(s * (o.width + 0.06)) / 2, o.sill + o.height / 2, face]}>
          <boxGeometry args={[0.06, o.height, 0.08]} />
          {steel}
        </mesh>
      ))}
      {o.infill !== 'none' && <Storefront o={o} />}
      {o.rollerBox !== false && (
        <mesh position={[0, head + 0.16, face + side * 0.12]} castShadow>
          <boxGeometry args={[o.width + 0.16, 0.32, 0.32]} />
          {steel}
        </mesh>
      )}
    </group>
  );
}

/** Outline around a selected opening, deep enough to show on both wall faces (and a shutter's box). */
function OpeningOutline({ plan, o }: { plan: Plan; o: Opening }) {
  const { x, z, yaw, thickness } = placement(plan, o);
  const extra = o.kind === 'shutter' ? 0.9 : 0.06;
  const top = o.kind === 'shutter' && o.rollerBox !== false ? 0.34 : 0.02;
  return (
    <group position={[x, 0, z]} rotation={[0, yaw, 0]}>
      <SelectionOutline width={o.width + 0.08} height={o.height + top} depth={thickness + extra} base={o.sill} />
    </group>
  );
}

interface Props {
  plan: Plan;
  selected: string | null;
  onSelect: (id: string) => void;
}

/** Doors, windows and garage doors; each can be clicked to select it. */
export function Openings3D({ plan, selected, onSelect }: Props) {
  return (
    <group>
      {Object.values(plan.openings).map((o) => {
        const isSelected = o.id === selected;
        const model =
          o.kind === 'door' ? <Door plan={plan} o={o} selected={isSelected} />
          : o.kind === 'shutter' ? <Shutter plan={plan} o={o} selected={isSelected} />
          : <Window plan={plan} o={o} selected={isSelected} />;
        return (
          <group key={o.id} onClick={selectOnClick(() => onSelect(o.id))}>
            {model}
            {isSelected && <OpeningOutline plan={plan} o={o} />}
          </group>
        );
      })}
    </group>
  );
}
