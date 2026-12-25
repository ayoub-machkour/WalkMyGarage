import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import { PerspectiveCamera, Vector3 } from 'three';
import type { OrbitControls } from 'three-stdlib';
import { useEditorStore } from '../editor2d/editorStore';
import { usePlanStore } from '../store/planStore';
import { viewPose, type CameraPose } from './cameraViews';
import { useViewStore } from './viewStore';

/** Length of a camera move between views, in seconds. */
const GLIDE = 0.8;

interface Glide {
  from: { camera: Vector3; target: Vector3; fov: number };
  to: CameraPose;
  t: number;
}

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

/**
 * Frames the plan on mount and on "Fit"; glides between named views (top, front, inside, focus).
 * Moves are animated frame by frame, asking for each frame because the canvas renders on demand.
 */
export function CameraRig() {
  const fitNonce = useEditorStore((s) => s.fitNonce);
  const view = useViewStore((s) => s.view);
  const camera = useThree((s) => s.camera) as PerspectiveCamera;
  const controls = useThree((s) => s.controls) as OrbitControls | null;
  const invalidate = useThree((s) => s.invalidate);
  const width = useThree((s) => s.size.width);
  const height = useThree((s) => s.size.height);
  const ready = width > 0 && height > 0 && controls !== null;
  const glide = useRef<Glide | null>(null);

  const place = (pose: CameraPose) => {
    if (!controls) return;
    controls.target.set(...pose.target);
    camera.position.set(...pose.camera);
    if (camera.fov !== pose.fov) {
      camera.fov = pose.fov;
      camera.updateProjectionMatrix();
    }
    controls.update();
  };

  useEffect(() => {
    if (!ready) return;
    glide.current = null;
    place(viewPose(usePlanStore.getState().plan, 'overview', width / height));
    // "Fit" is the overview: no named view stays highlighted.
    if (useViewStore.getState().view) useViewStore.setState({ view: null });
    invalidate();
    // Re-frame on explicit request or once the pane is measured, not on every resize.
  }, [fitNonce, ready]); // camera, controls and size are read at that moment

  useEffect(() => {
    if (!ready || !view) return;
    const { plan, selection } = usePlanStore.getState();
    glide.current = {
      from: { camera: camera.position.clone(), target: controls.target.clone(), fov: camera.fov },
      to: viewPose(plan, view.name, width / height, selection),
      t: 0,
    };
    invalidate();
  }, [view, ready]); // a new request starts a new glide

  useFrame((_, delta) => {
    const g = glide.current;
    if (!g || !controls) return;
    g.t = Math.min(1, g.t + delta / GLIDE);
    const k = ease(g.t);
    const lerp = (a: Vector3, b: readonly number[]) =>
      [a.x + (b[0]! - a.x) * k, a.y + (b[1]! - a.y) * k, a.z + (b[2]! - a.z) * k] as [number, number, number];
    place({ camera: lerp(g.from.camera, g.to.camera), target: lerp(g.from.target, g.to.target), fov: g.from.fov + (g.to.fov - g.from.fov) * k });
    if (g.t < 1) invalidate();
    else glide.current = null;
  });
  return null;
}
