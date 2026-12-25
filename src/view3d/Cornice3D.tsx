import { useMemo } from 'react';
import { DoubleSide } from 'three';
import { corniceRuns } from '../geometry/cornice';
import { sweepTriangles } from '../geometry/mesh';
import type { Plan } from '../model/types';
import { useTriangles } from './useTriangles';

/** Exterior roofline cornice and/or interior crown molding, swept with mitred corners. */
export function Cornice3D({ plan }: { plan: Plan }) {
  const triangles = useMemo(() => {
    const out: number[] = [];
    for (const run of corniceRuns(plan)) sweepTriangles(run.rings, out);
    return out;
  }, [plan]);
  const geometry = useTriangles(triangles);
  if (triangles.length === 0) return null;
  return (
    <mesh geometry={geometry} castShadow receiveShadow>
      <meshStandardMaterial color={plan.settings.cornice.color} roughness={0.85} side={DoubleSide} />
    </mesh>
  );
}
