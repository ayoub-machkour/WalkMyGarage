import { useEffect, useMemo } from 'react';
import { BufferGeometry, Float32BufferAttribute } from 'three';
import type { Triangles } from '../geometry/mesh';
import { worldUvs } from './materials/worldUvs';

/** Flat-shaded geometry with metre-based UVs from a triangle soup; disposed when replaced. */
export function useTriangles(triangles: Triangles): BufferGeometry {
  const geometry = useMemo(() => {
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(triangles, 3));
    g.setAttribute('uv', new Float32BufferAttribute(worldUvs(triangles), 2));
    g.computeVertexNormals();
    g.computeBoundingSphere();
    return g;
  }, [triangles]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return geometry;
}
