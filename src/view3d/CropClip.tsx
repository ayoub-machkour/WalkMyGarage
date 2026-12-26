import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type ReactNode } from 'react';
import { DoubleSide, Plane, Vector3, type Group, type Material, type Mesh } from 'three';
import { keptBox } from '../model/crop';
import type { Item } from '../model/types';

/** The model's materials are shared between objects, so a cropped object gets its own copies. */
function ownMaterials(mesh: Mesh): Material[] {
  if (!mesh.userData.cropOwned) {
    const own = (Array.isArray(mesh.material) ? mesh.material : [mesh.material]).map((m) => {
      const copy = m.clone();
      // Seen from inside the cut, the faces on the far side show instead of a hole.
      copy.side = DoubleSide;
      copy.needsUpdate = true;
      return copy;
    });
    mesh.material = Array.isArray(mesh.material) ? own : own[0]!;
    mesh.userData.cropOwned = own;
  }
  return mesh.userData.cropOwned as Material[];
}

/**
 * Cuts away the cropped sides of an object (everything outside its kept box) with clipping
 * planes in the object's own frame, whatever model it uses.
 */
export function CropClip({ item, children }: { item: Item; children: ReactNode }) {
  const group = useRef<Group>(null);
  const planes = useMemo(() => [new Plane(), new Plane(), new Plane(), new Plane()], []);
  const owned = useRef(new Set<Material>());

  useFrame(() => {
    const g = group.current;
    if (!g) return;
    g.updateWorldMatrix(true, false);
    const k = keptBox(item);
    // three.js keeps what lies where normal . p + constant >= 0.
    planes[0]!.set(new Vector3(1, 0, 0), -k.x0).applyMatrix4(g.matrixWorld);
    planes[1]!.set(new Vector3(-1, 0, 0), k.x1).applyMatrix4(g.matrixWorld);
    planes[2]!.set(new Vector3(0, 0, 1), -k.z0).applyMatrix4(g.matrixWorld);
    planes[3]!.set(new Vector3(0, 0, -1), k.z1).applyMatrix4(g.matrixWorld);
    g.traverse((o) => {
      const mesh = o as Mesh;
      if (!mesh.isMesh) return;
      for (const m of ownMaterials(mesh)) {
        m.clippingPlanes = planes;
        owned.current.add(m);
      }
    });
  });

  useEffect(
    () => () => {
      for (const m of owned.current) m.dispose();
    },
    [],
  );
  return <group ref={group}>{children}</group>;
}
