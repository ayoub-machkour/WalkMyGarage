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

/**
 * The filler where three or more walls meet takes the finish most of those walls have, not the plan default.
 * Where an inside wall (a partition) meets the rest, the filler is seen from inside the room, so it takes the
 * inside finishes instead of the outside of the building.
 */
export function hubSurface(plan: Plan, nodeId: Id, exterior: ReadonlySet<Id> = new Set(Object.keys(plan.walls))): Surface {
  const walls = wallsAtNode(plan, nodeId);
  const inside = walls.some((w) => !exterior.has(w.id));
  const finishes = walls.map((w) => (inside ? wallInner(plan, w) : wallSurface(plan, w)));
  const counts = new Map<string, { surface: Surface; n: number }>();
  for (const s of finishes) {
    const key = `${s.material}|${s.color ?? ''}`;
    counts.set(key, { surface: s, n: (counts.get(key)?.n ?? 0) + 1 });
  }
  return [...counts.values()].sort((p, q) => q.n - p.n)[0]?.surface ?? plan.settings.wallSurface;
}

function Hub({ plan, hub, exterior }: { plan: Plan; hub: PlanGeometry['hubs'][number]; exterior: ReadonlySet<Id> }) {
  const triangles = useMemo(() => {
    const out: number[] = [];
    prismTriangles({ polygon: hub.polygon, z0: hub.base, z1: hub.height }, out);
    return out;
  }, [hub]);
  const mesh = useTriangles(triangles);
  const surface = hubSurface(plan, hub.nodeId, exterior);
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
  const exterior = useMemo(() => new Set(geometry.walls.filter((w) => w.exterior).map((w) => w.id)), [geometry]);
  return (
    <group>
      {/* A wall made only to hold a door is not drawn: you see the door, not a wall around it. */}
      {geometry.walls.filter((w) => !(plan.walls[w.id]?.stub && !plan.walls[w.id]?.stubShown)).map((w) => (
        <WallMesh key={w.id} plan={plan} wall={w} selected={selectedWalls.has(w.id)} onSelect={onSelect} />
      ))}
      {geometry.hubs.map((hub) => (
        <Hub key={hub.nodeId} plan={plan} hub={hub} exterior={exterior} />
      ))}
    </group>
  );
}
