import { useGLTF } from '@react-three/drei';
import { useThree } from '@react-three/fiber';
import { Component, Suspense, useEffect, useMemo, type ReactNode } from 'react';
import { Box3, EdgesGeometry, BoxGeometry, type Mesh, type Object3D } from 'three';
import type { Item } from '../../model/types';
import { palette } from '../../ui/theme';
import { lookMaterial } from '../materials/SurfaceMaterial';
import { surfaceLook } from '../materials/surfaceLook';
import { fitToBox, type Bounds } from './fit';
import type { RealisticModelRef } from './registry';

/** Shows `fallback` if a model file cannot be loaded or parsed. */
class ModelBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

const boundsCache = new WeakMap<Object3D, Bounds>();

function boundsOf(scene: Object3D): Bounds {
  const cached = boundsCache.get(scene);
  if (cached) return cached;
  const box = new Box3().setFromObject(scene);
  const bounds: Bounds = { min: box.min.toArray(), max: box.max.toArray() };
  boundsCache.set(scene, bounds);
  return bounds;
}

function Loaded({ url, turn, item }: { url: string; turn: boolean; item: Item }) {
  // No Draco or Meshopt decoders: the files are plain glTF, and decoders would be extra downloads.
  const { scene } = useGLTF(url, false, false);
  const instance = useMemo(() => {
    const copy = scene.clone(true);
    copy.traverse((o) => {
      if ((o as Mesh).isMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
      }
    });
    return copy;
  }, [scene]);
  useSurfaceOn(instance, item);
  const fit = fitToBox(boundsOf(scene), item);
  // The fitted box is centred on the origin, so a half turn keeps it in place.
  return (
    <group rotation={[0, turn ? Math.PI : 0, 0]}>
      <primitive object={instance} scale={fit.scale} position={fit.position} />
    </group>
  );
}

/** Paints every mesh of a loaded model with the item's chosen surface, or restores the model's own materials. */
function useSurfaceOn(instance: Object3D, item: Item) {
  const material = item.surface?.material;
  const color = item.surface?.color;
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    if (!material) return;
    const override = lookMaterial(surfaceLook({ material, color: color ?? null }));
    const own = new Map<Mesh, Mesh['material']>();
    instance.traverse((o) => {
      const mesh = o as Mesh;
      if (!mesh.isMesh) return;
      own.set(mesh, mesh.material);
      mesh.material = override;
      mesh.castShadow = override.opacity === 1;
    });
    invalidate();
    return () => {
      for (const [mesh, m] of own) {
        mesh.material = m;
        mesh.castShadow = true;
      }
      override.dispose();
      invalidate();
    };
  }, [instance, material, color, invalidate]);
}

/** Outline of the object's box, drawn when it is selected. */
export function SelectionBox({ item }: { item: Item }) {
  const edges = useMemo(() => new EdgesGeometry(new BoxGeometry(item.width, item.height, item.depth)), [item.width, item.height, item.depth]);
  return (
    <lineSegments geometry={edges} position={[0, item.height / 2, 0]}>
      <lineBasicMaterial color={palette.accent} />
    </lineSegments>
  );
}

interface Props {
  model: RealisticModelRef;
  item: Item;
  selected: boolean;
  /** Procedural model shown while loading or if the file fails. */
  fallback: ReactNode;
}

/** Realistic model fitted into the item's box, with the procedural model as fallback. */
export function RealisticModel({ model, item, selected, fallback }: Props) {
  return (
    <>
      <ModelBoundary fallback={fallback}>
        <Suspense fallback={fallback}>
          <Loaded url={model.url} turn={model.turn} item={item} />
        </Suspense>
      </ModelBoundary>
      {selected && <SelectionBox item={item} />}
    </>
  );
}
