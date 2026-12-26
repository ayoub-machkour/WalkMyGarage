import { useMemo } from 'react';
import { ExtrudeGeometry, Path, Shape } from 'three';
import type { Item, Vec2 } from '../model/types';
import { Mat, MAT } from './furniture/primitives';

/** A block with through holes (sink openings): the outline extruded with the holes cut out. */
export function HoledBlock({ item, holes, hl }: { item: Item; holes: readonly (readonly Vec2[])[]; hl: boolean }) {
  const geometry = useMemo(() => {
    const hw = item.width / 2;
    const hd = item.depth / 2;
    // Shape y is the object's -z: after the lay-down turn below the shape point (x, y) lands at z = -y.
    const shape = new Shape();
    shape.moveTo(-hw, -hd);
    shape.lineTo(hw, -hd);
    shape.lineTo(hw, hd);
    shape.lineTo(-hw, hd);
    shape.closePath();
    for (const h of holes) {
      const path = new Path();
      h.forEach((p, i) => (i === 0 ? path.moveTo(p.x, -p.y) : path.lineTo(p.x, -p.y)));
      path.closePath();
      shape.holes.push(path);
    }
    const g = new ExtrudeGeometry(shape, { depth: item.height, bevelEnabled: false });
    g.rotateX(-Math.PI / 2);
    return g;
  }, [item.width, item.depth, item.height, holes]);
  return (
    <mesh geometry={geometry} castShadow receiveShadow>
      <Mat m={MAT.stone} highlight={hl} />
    </mesh>
  );
}
