import { useMemo } from 'react';
import { insideFaceSign, type PlanGeometry, type WallGeometry } from '../geometry/derive';
import { prismTriangles } from '../geometry/mesh';
import type { Id, Plan } from '../model/types';
import { isGlass, type Surface } from '../model/materials';
import { wallInner, wallSurface } from '../model/surfaces';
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
  // The inside face goes to its own mesh so it can have another material than the rest of the wall.
  const split = useMemo(() => {
    const outside: number[] = [];
    const inside: number[] = [];
    const sign = insideFaceSign(plan, wall);
    wallTriangles(plan, plan.walls[wall.id]!, outside, { sign, out: inside });
    return { outside, inside };
  }, [plan, wall]);
  const outsideGeometry = useTriangles(split.outside);
  const insideGeometry = useTriangles(split.inside);
  const surface = wallSurface(plan, plan.walls[wall.id]!);
  const inner = wallInner(plan, plan.walls[wall.id]!);
  const click = selectOnClick((additive) => onSelect(wall.id, additive));
  return (
    <>
      <mesh geometry={outsideGeometry} castShadow={!isGlass(surface.material)} receiveShadow onClick={click}>
        <SurfaceMaterial surface={surface} highlight={selected} />
      </mesh>
      <mesh geometry={insideGeometry} castShadow={!isGlass(inner.material)} receiveShadow onClick={click}>
        <SurfaceMaterial surface={inner} highlight={selected} />
      </mesh>
    </>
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
