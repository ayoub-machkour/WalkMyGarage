import { openingFrame } from '../geometry/wallPieces';
import type { Opening, Plan } from '../model/types';
import { palette } from '../ui/theme';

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

export function Openings3D({ plan, selected }: { plan: Plan; selected: string | null }) {
  return (
    <group>
      {Object.values(plan.openings).map((o) =>
        o.kind === 'door' ? (
          <Door key={o.id} plan={plan} o={o} selected={o.id === selected} />
        ) : (
          <Window key={o.id} plan={plan} o={o} selected={o.id === selected} />
        ),
      )}
    </group>
  );
}
