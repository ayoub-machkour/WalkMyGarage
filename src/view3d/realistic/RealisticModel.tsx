import { useGLTF } from '@react-three/drei';
import { useThree } from '@react-three/fiber';
import { Component, Suspense, useEffect, useMemo, type ReactNode } from 'react';
import { AnimationMixer, Box3, type AnimationClip, type Mesh, type Object3D, type SkinnedMesh } from 'three';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
import type { Item } from '../../model/types';
import { lookMaterial } from '../materials/SurfaceMaterial';
import { SelectionOutline } from '../SelectionOutline';
import { surfaceLook } from '../materials/surfaceLook';
import { fitToBox, type Bounds } from './fit';
import type { QuarterTurns, RealisticModelRef } from './registry';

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

/**
 * Characters come in a neutral T-pose with their real pose stored as an animation clip. Freeze
 * the first frame of the clip so a seated guest sits, and refresh the skinned bounds to match.
 */
function applyPose(instance: Object3D, clips: readonly AnimationClip[]) {
  const clip = clips[0];
  if (!clip) return;
  const mixer = new AnimationMixer(instance);
  mixer.clipAction(clip).play();
  mixer.setTime(0);
  instance.updateMatrixWorld(true);
  instance.traverse((o) => {
    const skinned = o as SkinnedMesh;
    if (!skinned.isSkinnedMesh) return;
    skinned.skeleton.update();
    skinned.computeBoundingBox();
    skinned.frustumCulled = false;
  });
}

function Loaded({ url, quarterTurns, item }: { url: string; quarterTurns: QuarterTurns; item: Item }) {
  // No Draco or Meshopt decoders: the files are plain glTF, and decoders would be extra downloads.
  const { scene, animations } = useGLTF(url, false, false);
  const instance = useMemo(() => {
    // Skinned characters must be cloned with their own skeleton.
    const copy = cloneSkinned(scene);
    applyPose(copy, animations);
    copy.traverse((o) => {
      if ((o as Mesh).isMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
      }
    });
    return copy;
  }, [scene, animations]);
  useSurfaceOn(instance, item);
  // A quarter-turned model lies across the box: fit its x to the depth and its z to the width.
  const across = quarterTurns % 2 === 1;
  const fit = fitToBox(boundsOf(instance), across ? { width: item.depth, depth: item.width, height: item.height } : item);
  // The fitted box is centred on the origin, so turning keeps it in place.
  return (
    <group rotation={[0, (quarterTurns * Math.PI) / 2, 0]}>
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
          <Loaded url={model.url} quarterTurns={model.quarterTurns} item={item} />
        </Suspense>
      </ModelBoundary>
      {selected && <SelectionOutline width={item.width} height={item.height} depth={item.depth} />}
    </>
  );
}
