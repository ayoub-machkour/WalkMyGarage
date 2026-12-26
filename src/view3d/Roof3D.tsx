import { useMemo } from 'react';
import { offsetLoop } from '../geometry/offset';
import { exteriorFaces } from '../geometry/rooms';
import type { Plan } from '../model/types';
import { palette } from '../ui/theme';
import { slabTriangles } from './polygonSlab';
import { useTriangles } from './useTriangles';

/** Flat roof slab covering each building outline, sitting on the walls. */
export function Roof3D({ plan }: { plan: Plan }) {
  const triangles = useMemo(() => {
    const out: number[] = [];
    if (!plan.settings.showRoof) return out;
    for (const face of exteriorFaces(plan)) {
      const walls = face.edges.map((e) => plan.walls[e.wallId]!);
      const outline = offsetLoop(face.polygon, walls.map((w) => w.thickness / 2));
      const top = Math.max(...walls.map((w) => (w.elevation ?? 0) + w.height));
      slabTriangles(outline, top, top + plan.settings.roofThickness, out);
    }
    return out;
  }, [plan]);
  const geometry = useTriangles(triangles);
  if (triangles.length === 0) return null;
  return (
    <mesh geometry={geometry} castShadow receiveShadow>
      <meshStandardMaterial color={palette.roof} roughness={0.9} />
    </mesh>
  );
}
