import { useMemo } from 'react';
import type { PlanGeometry, WallGeometry } from '../geometry/derive';
import { prismTriangles } from '../geometry/mesh';
import type { Id, Plan } from '../model/types';
import { isGlass, type Surface } from '../model/materials';
import { wallSurface } from '../model/surfaces';
import { SurfaceMaterial } from './materials/SurfaceMaterial';
import { selectOnClick } from './selectOnClick';
import { useTriangles } from './useTriangles';
import { wallTriangles } from './wallMesh';

interface WallMeshProps {
  plan: Plan;
  wall: WallGeometry;
  selected: boolean;
  onSelect: (id: Id, additive: boolean) => void;
}

function WallMesh({ plan, wall, selected, onSelect }: WallMeshProps) {
  const triangles = useMemo(() => wallTriangles(plan, plan.walls[wall.id]!), [plan, wall.id]);
  const geometry = useTriangles(triangles);
  const surface = wallSurface(plan, plan.walls[wall.id]!);
  return (
    <mesh
      geometry={geometry}
      castShadow={!isGlass(surface.material)}
      receiveShadow
      onClick={selectOnClick((additive) => onSelect(wall.id, additive))}
    >
      <SurfaceMaterial surface={surface} highlight={selected} />
    </mesh>
  );
}

function Hubs({ geometry, surface }: { geometry: PlanGeometry; surface: Surface }) {
  const triangles = useMemo(() => {
    const out: number[] = [];
    for (const hub of geometry.hubs) prismTriangles({ polygon: hub.polygon, z0: hub.base, z1: hub.height }, out);
    return out;
  }, [geometry.hubs]);
  const mesh = useTriangles(triangles);
  return (
    <mesh geometry={mesh} castShadow={!isGlass(surface.material)} receiveShadow>
      <SurfaceMaterial surface={surface} />
    </mesh>
  );
}

interface Props {
  plan: Plan;
  geometry: PlanGeometry;
  selectedWalls: ReadonlySet<Id>;
  onSelect: (id: Id, additive: boolean) => void;
}

export function Walls3D({ plan, geometry, selectedWalls, onSelect }: Props) {
  return (
    <group>
      {geometry.walls.map((w) => (
        <WallMesh key={w.id} plan={plan} wall={w} selected={selectedWalls.has(w.id)} onSelect={onSelect} />
      ))}
      <Hubs geometry={geometry} surface={plan.settings.wallSurface} />
    </group>
  );
}
