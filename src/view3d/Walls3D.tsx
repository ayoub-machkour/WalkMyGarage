import { useMemo } from 'react';
import { insideFaceSign, type PlanGeometry, type WallGeometry } from '../geometry/derive';
import { prismTriangles } from '../geometry/mesh';
import { wallsAtNode } from '../model/queries';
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

/** The filler where three or more walls meet takes the finish most of those walls have, not the plan default. */
export function hubSurface(plan: Plan, nodeId: Id): Surface {
  const finishes = wallsAtNode(plan, nodeId).map((w) => wallSurface(plan, w));
  const counts = new Map<string, { surface: Surface; n: number }>();
  for (const s of finishes) {
    const key = `${s.material}|${s.color ?? ''}`;
    counts.set(key, { surface: s, n: (counts.get(key)?.n ?? 0) + 1 });
  }
  return [...counts.values()].sort((p, q) => q.n - p.n)[0]?.surface ?? plan.settings.wallSurface;
}

function Hub({ plan, hub }: { plan: Plan; hub: PlanGeometry['hubs'][number] }) {
  const triangles = useMemo(() => {
    const out: number[] = [];
    prismTriangles({ polygon: hub.polygon, z0: hub.base, z1: hub.height }, out);
    return out;
  }, [hub]);
  const mesh = useTriangles(triangles);
  const surface = hubSurface(plan, hub.nodeId);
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
      {geometry.hubs.map((hub) => (
        <Hub key={hub.nodeId} plan={plan} hub={hub} />
      ))}
    </group>
  );
}
