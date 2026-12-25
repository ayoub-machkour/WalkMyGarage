import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import { MathUtils, Vector3, type PerspectiveCamera } from 'three';
import type { OrbitControls } from 'three-stdlib';
import { resolveMove, walkObstacles } from '../geometry/walk';
import { usePlanStore } from '../store/planStore';
import { EYE_HEIGHT } from './cameraViews';
import { useViewStore } from './viewStore';
import { held, KEY_ACTIONS } from './walkInput';

const WALK_SPEED = 1.4;
const RUN_SPEED = 3;
const TURN_SPEED = 1.8;
const LOOK_SPEED = 0.004;
const MAX_PITCH = 1.2;
/** A slow frame must not become one huge step. */
const MAX_DELTA = 0.1;
export const WALK_FOV = 70;

function isTyping(target: EventTarget | null): boolean {
  return target instanceof HTMLElement && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName);
}

/**
 * First-person walk: W/A/S/D or the arrows move and turn, dragging looks around, Shift runs.
 * The walker is stopped by walls and furniture and passes through doors.
 */
export function WalkRig() {
  const walking = useViewStore((s) => s.walking);
  const plan = usePlanStore((s) => s.plan);
  const camera = useThree((s) => s.camera) as PerspectiveCamera;
  const controls = useThree((s) => s.controls) as OrbitControls | null;
  const dom = useThree((s) => s.gl.domElement);
  const invalidate = useThree((s) => s.invalidate);
  const obstacles = useMemo(() => walkObstacles(plan), [plan]);
  const pose = useRef({ x: 0, y: 0, yaw: 0, pitch: 0 });

  const applyPose = () => {
    const { x, y, yaw, pitch } = pose.current;
    camera.position.set(x, EYE_HEIGHT, y);
    camera.rotation.set(pitch, yaw, 0, 'YXZ');
  };

  useEffect(() => {
    if (!walking) return;
    const { walker } = useViewStore.getState();
    if (!walker) return;
    pose.current = { x: walker.x, y: walker.y, yaw: -walker.yaw, pitch: 0 };
    camera.fov = WALK_FOV;
    camera.updateProjectionMatrix();
    applyPose();
    invalidate();

    const onKey = (down: boolean) => (e: KeyboardEvent) => {
      if (isTyping(e.target)) return;
      if (down && e.code === 'Escape') return useViewStore.getState().stopWalk();
      const action = KEY_ACTIONS[e.code];
      if (!action) return;
      e.preventDefault();
      if (down) held.add(action);
      else held.delete(action);
      invalidate();
    };
    const keyDown = onKey(true);
    const keyUp = onKey(false);
    const blur = () => held.clear();

    let dragging = false;
    const onDown = (e: PointerEvent) => {
      dragging = true;
      dom.setPointerCapture(e.pointerId);
    };
    const onMove = (e: PointerEvent) => {
      if (!dragging) return;
      pose.current.yaw -= e.movementX * LOOK_SPEED;
      pose.current.pitch = MathUtils.clamp(pose.current.pitch - e.movementY * LOOK_SPEED, -MAX_PITCH, MAX_PITCH);
      applyPose();
      invalidate();
    };
    const onUp = () => (dragging = false);

    window.addEventListener('keydown', keyDown);
    window.addEventListener('keyup', keyUp);
    window.addEventListener('blur', blur);
    dom.addEventListener('pointerdown', onDown);
    dom.addEventListener('pointermove', onMove);
    dom.addEventListener('pointerup', onUp);
    dom.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('keydown', keyDown);
      window.removeEventListener('keyup', keyUp);
      window.removeEventListener('blur', blur);
      dom.removeEventListener('pointerdown', onDown);
      dom.removeEventListener('pointermove', onMove);
      dom.removeEventListener('pointerup', onUp);
      dom.removeEventListener('pointercancel', onUp);
      held.clear();
      // Leave the orbit target straight ahead so the glide back does not swing the view.
      if (controls) {
        const ahead = new Vector3(0, 0, -2).applyEuler(camera.rotation).add(camera.position);
        controls.target.copy(ahead);
      }
    };
  }, [walking]); // starts and ends with the walk; the rest is read from refs and the store

  useFrame((_, delta) => {
    if (!walking) return;
    const dt = Math.min(delta, MAX_DELTA);
    const p = pose.current;
    const turn = (held.has('turnLeft') ? 1 : 0) - (held.has('turnRight') ? 1 : 0);
    const ahead = (held.has('forward') ? 1 : 0) - (held.has('back') ? 1 : 0);
    const side = (held.has('right') ? 1 : 0) - (held.has('left') ? 1 : 0);
    if (!turn && !ahead && !side) return;

    p.yaw += turn * TURN_SPEED * dt;
    if (ahead || side) {
      // Plan coordinates: forward is (-sin yaw, -cos yaw) with yaw about the world y axis.
      const fx = -Math.sin(p.yaw);
      const fy = -Math.cos(p.yaw);
      const dx = ahead * fx + side * -fy;
      const dy = ahead * fy + side * fx;
      const len = Math.hypot(dx, dy) || 1;
      const speed = (held.has('run') ? RUN_SPEED : WALK_SPEED) * dt;
      const to = { x: p.x + (dx / len) * speed, y: p.y + (dy / len) * speed };
      const next = resolveMove(obstacles, { x: p.x, y: p.y }, to);
      p.x = next.x;
      p.y = next.y;
    }
    applyPose();
    useViewStore.getState().setWalker({ x: p.x, y: p.y, yaw: -p.yaw });
    invalidate();
  });
  return null;
}
