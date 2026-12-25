import type { ThreeEvent } from '@react-three/fiber';
import { useMemo } from 'react';
import type { PlanGeometry, WallGeometry } from '../geometry/derive';
import { prismTriangles } from '../geometry/mesh';
import type { Id, Plan } from '../model/types';
import { palette } from '../ui/theme';
import { useTriangles } from './useTriangles';
import { wallTriangles } from './wallMesh';

interface WallMeshProps {
  plan: Plan;
  wall: WallGeometry;
  selected: boolean;
  onSelect: (id: Id) => void;
}

function WallMesh({ plan, wall, selected, onSelect }: WallMeshProps) {
  const triangles = useMemo(() => wallTriangles(plan, plan.walls[wall.id]!), [plan, wall.id]);
  const geometry = useTriangles(triangles);
  return (
    <mesh
      geometry={geometry}
      castShadow
      receiveShadow
      onClick={(e: ThreeEvent<MouseEvent>) => {
        e.stopPropagation();
        onSelect(wall.id);
      }}
    >
      <meshStandardMaterial color={selected ? palette.accent : palette.plaster} roughness={0.92} />
    </mesh>
  );
}

function Hubs({ geometry }: { geometry: PlanGeometry }) {
  const triangles = useMemo(() => {
    const out: number[] = [];
    for (const hub of geometry.hubs) prismTriangles({ polygon: hub.polygon, z0: 0, z1: hub.height }, out);
    return out;
  }, [geometry.hubs]);
  const mesh = useTriangles(triangles);
  return (
    <mesh geometry={mesh} castShadow receiveShadow>
      <meshStandardMaterial color={palette.plaster} roughness={0.92} />
    </mesh>
  );
}

interface Props {
  plan: Plan;
  geometry: PlanGeometry;
  selectedWall: Id | null;
  onSelect: (id: Id) => void;
}

export function Walls3D({ plan, geometry, selectedWall, onSelect }: Props) {
  return (
    <group>
      {geometry.walls.map((w) => (
        <WallMesh key={w.id} plan={plan} wall={w} selected={w.id === selectedWall} onSelect={onSelect} />
      ))}
      <Hubs geometry={geometry} />
    </group>
  );
}
