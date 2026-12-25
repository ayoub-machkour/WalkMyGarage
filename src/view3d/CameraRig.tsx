import { useThree } from '@react-three/fiber';
import { useEffect } from 'react';
import type { OrbitControls } from 'three-stdlib';
import { useEditorStore } from '../editor2d/editorStore';
import { usePlanStore } from '../store/planStore';
import { frameScene } from './sceneBounds';

/** Frames the plan on mount and whenever "Fit" is requested, using the pane's real aspect. */
export function CameraRig() {
  const fitNonce = useEditorStore((s) => s.fitNonce);
  const camera = useThree((s) => s.camera);
  const controls = useThree((s) => s.controls) as OrbitControls | null;
  const width = useThree((s) => s.size.width);
  const height = useThree((s) => s.size.height);
  const ready = width > 0 && height > 0 && controls !== null;

  useEffect(() => {
    if (!ready) return;
    const frame = frameScene(usePlanStore.getState().plan, width / height);
    controls.target.set(...frame.target);
    camera.position.set(...frame.camera);
    controls.update();
    // Re-frame on explicit request or once the pane is measured, not on every resize.
  }, [fitNonce, ready]); // camera, controls and size are read at that moment
  return null;
}
