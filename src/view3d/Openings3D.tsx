import { openingFrame } from '../geometry/wallPieces';
import { repeatCount } from '../model/limits';
import type { Opening, Plan } from '../model/types';
import { palette } from '../ui/theme';
import { selectOnClick } from './selectOnClick';

const FRAME = 0.05;
const LEAF = 0.04;

/** Position and yaw for a box aligned with the opening's wall (plan y maps to world z). */
function placement(plan: Plan, o: Opening) {
  const { center, dir, thickness } = openingFrame(plan, o);
  return { x: center.x, z: center.y, yaw: -Math.atan2(dir.y, dir.x), thickness };
}

function Door({ plan, o, selected }: { plan: Plan; o: Opening; selected: boolean }) {
  const { x, z, yaw, thickness } = placement(plan, o);
  const wood = selected ? palette.accent : palette.wood;
  return (
    <group position={[x, 0, z]} rotation={[0, yaw, 0]}>
      <mesh position={[0, o.height / 2, 0]} castShadow>
        <boxGeometry args={[o.width - 2 * FRAME, o.height - FRAME, LEAF]} />
        <meshStandardMaterial color={wood} roughness={0.6} />
      </mesh>
      <mesh position={[0, o.height - FRAME / 2, 0]}>
        <boxGeometry args={[o.width, FRAME, thickness + 0.01]} />
        <meshStandardMaterial color={palette.plaster} />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh key={side} position={[(side * (o.width - FRAME)) / 2, o.height / 2, 0]}>
          <boxGeometry args={[FRAME, o.height, thickness + 0.01]} />
          <meshStandardMaterial color={palette.plaster} />
        </mesh>
      ))}
    </group>
  );
}

function Window({ plan, o, selected }: { plan: Plan; o: Opening; selected: boolean }) {
  const { x, z, yaw, thickness } = placement(plan, o);
  const frameColor = selected ? palette.accent : '#f7f3ec';
  const cy = o.sill + o.height / 2;
  return (
    <group position={[x, 0, z]} rotation={[0, yaw, 0]}>
      <mesh position={[0, cy, 0]}>
        <boxGeometry args={[o.width - 2 * FRAME, o.height - 2 * FRAME, 0.012]} />
        <meshPhysicalMaterial color={palette.glass} transparent opacity={0.35} roughness={0.05} metalness={0.1} />
      </mesh>
      {[o.sill + FRAME / 2, o.sill + o.height - FRAME / 2].map((y) => (
        <mesh key={y} position={[0, y, 0]}>
          <boxGeometry args={[o.width, FRAME, thickness * 0.6]} />
          <meshStandardMaterial color={frameColor} />
        </mesh>
      ))}
      {[-1, 1].map((side) => (
        <mesh key={side} position={[(side * (o.width - FRAME)) / 2, cy, 0]}>
          <boxGeometry args={[FRAME, o.height, thickness * 0.6]} />
          <meshStandardMaterial color={frameColor} />
        </mesh>
      ))}
      {/* Exterior sill ledge */}
      <mesh position={[0, o.sill - 0.02, 0]}>
        <boxGeometry args={[o.width + 0.1, 0.04, thickness + 0.06]} />
        <meshStandardMaterial color={palette.plaster} />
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
        <meshPhysicalMaterial color={palette.glass} transparent opacity={0.3} roughness={0.05} metalness={0.1} />
      </mesh>
      {[o.sill + 0.03, o.sill + o.height - 0.03].map((y) => (
        <mesh key={y} position={[0, y, 0]}>
          <boxGeometry args={[o.width, 0.06, 0.06]} />
          <meshStandardMaterial {...frame} />
        </mesh>
      ))}
      {[-1, 1, ...(o.infill === 'door' ? [0] : [])].map((s) => (
        <mesh key={s} position={[(s * (o.width - 0.06)) / 2, cy, 0]}>
          <boxGeometry args={[0.06, o.height, 0.06]} />
          <meshStandardMaterial {...frame} />
        </mesh>
      ))}
      {o.infill === 'door' && (
        <>
          <mesh position={[0, Math.min(2.4, o.height - 0.1), 0]}>
            <boxGeometry args={[o.width, 0.05, 0.06]} />
            <meshStandardMaterial {...frame} />
          </mesh>
          {[-1, 1].map((s) => (
            <mesh key={`h${s}`} position={[s * 0.12, o.sill + 1.05, 0.05]}>
              <boxGeometry args={[0.025, 0.5, 0.025]} />
              <meshStandardMaterial color="#c3c7ca" metalness={0.7} roughness={0.3} />
            </mesh>
          ))}
        </>
      )}
    </group>
  );
}
const metal = { color: '#b9bec2', metalness: 0.55, roughness: 0.42 } as const;

/** Motorised roller shutter: ribbed curtain when closed, roller box and rails always. */
function Shutter({ plan, o, selected }: { plan: Plan; o: Opening; selected: boolean }) {
  const { x, z, yaw, thickness } = placement(plan, o);
  const side = o.flip ? -1 : 1;
  const face = side * (thickness / 2 + 0.04);
  const head = o.sill + o.height;
  const slats = o.closed ? repeatCount(o.height / SLAT) : 0;
  const color = selected ? palette.accent : metal.color;
  return (
    <group position={[x, 0, z]} rotation={[0, yaw, 0]}>
      {Array.from({ length: slats }, (_, i) => (
        <mesh key={i} position={[0, o.sill + (i + 0.5) * (o.height / slats), face]} castShadow>
          <boxGeometry args={[o.width, (o.height / slats) * 0.9, 0.035]} />
          <meshStandardMaterial {...metal} color={color} />
        </mesh>
      ))}
      {/* Bottom bar shows under the box when the shutter is rolled up. */}
      <mesh position={[0, o.closed ? o.sill + 0.03 : head - 0.04, face]}>
        <boxGeometry args={[o.width, 0.06, 0.06]} />
        <meshStandardMaterial {...metal} color="#8f969b" />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[(s * (o.width + 0.06)) / 2, o.sill + o.height / 2, face]}>
          <boxGeometry args={[0.06, o.height, 0.08]} />
          <meshStandardMaterial {...metal} color="#9aa1a6" />
        </mesh>
      ))}
      {o.infill !== 'none' && <Storefront o={o} />}
      <mesh position={[0, head + 0.16, face + side * 0.12]} castShadow>
        <boxGeometry args={[o.width + 0.16, 0.32, 0.32]} />
        <meshStandardMaterial {...metal} color="#a7adb1" />
      </mesh>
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
          </group>
        );
      })}
    </group>
  );
}
