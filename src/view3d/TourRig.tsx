import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import { Vector3, type PerspectiveCamera } from 'three';
import type { OrbitControls } from 'three-stdlib';
import { roomLabel } from '../editor2d/layers/RoomsLayer';
import { findRooms } from '../geometry/rooms';
import { buildTour, type TourPose } from '../geometry/tour';
import { usePlanStore } from '../store/planStore';
import { EYE_HEIGHT } from './cameraViews';
import { useViewStore } from './viewStore';
import { WALK_FOV } from './WalkRig';

/** How often the on-screen clock, caption and 2D marker are refreshed, in seconds. */
const REPORT_EVERY = 0.12;

function isTyping(target: EventTarget | null): boolean {
  return target instanceof HTMLElement && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName);
}

/** Plays the automatic tour: the camera follows the planned route, turning in each room. */
export function TourRig() {
  const touring = useViewStore((s) => s.touring);
  const seek = useViewStore((s) => s.tour.seek);
  const playing = useViewStore((s) => s.tour.playing);
  const plan = usePlanStore((s) => s.plan);
  const camera = useThree((s) => s.camera) as PerspectiveCamera;
  const controls = useThree((s) => s.controls) as OrbitControls | null;
  const invalidate = useThree((s) => s.invalidate);
  const tour = useMemo(() => (touring ? buildTour(plan) : null), [touring, plan]);
  const rooms = useMemo(() => (touring ? findRooms(plan) : []), [touring, plan]);
  const clock = useRef({ time: 0, sinceReport: 0 });

  const show = (pose: TourPose, report: boolean) => {
    camera.position.set(pose.x, EYE_HEIGHT, pose.y);
    camera.rotation.set(pose.pitch, -pose.yaw, 0, 'YXZ');
    if (!report || !tour) return;
    const key = tour.roomAt(clock.current.time);
    const index = rooms.findIndex((r) => r.key === key);
    const patch: Parameters<ReturnType<typeof useViewStore.getState>['reportTour']>[0] = { time: clock.current.time, duration: tour.duration };
    if (index >= 0) patch.caption = roomLabel(plan.roomNames, rooms[index]!, index);
    useViewStore.getState().reportTour(patch);
    useViewStore.getState().setWalker({ x: pose.x, y: pose.y, yaw: pose.yaw });
  };

  // Start, restart and seek: jump to the requested time.
  useEffect(() => {
    if (!touring) return;
    if (!tour) return void useViewStore.getState().requestView('overview'); // nothing to show
    camera.fov = WALK_FOV;
    camera.updateProjectionMatrix();
    clock.current.time = Math.min(useViewStore.getState().tour.time, tour.duration);
    show(tour.poseAt(clock.current.time), true);
    invalidate();
  }, [touring, tour, seek]);

  // The canvas draws on demand: wake it when playback resumes.
  useEffect(() => {
    if (touring && playing) invalidate();
  }, [touring, playing, invalidate]);

  useEffect(() => {
    if (!touring) return;
    const onKey = (e: KeyboardEvent) => {
      if (isTyping(e.target)) return;
      if (e.code === 'Escape') return useViewStore.getState().requestView('overview');
      if (e.code === 'Space') {
        e.preventDefault();
        useViewStore.getState().toggleTourPlay();
        invalidate();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      // Leave the orbit target straight ahead so the glide back does not swing the view.
      if (controls) controls.target.copy(new Vector3(0, 0, -2).applyEuler(camera.rotation).add(camera.position));
    };
  }, [touring]);

  useFrame((_, delta) => {
    const ui = useViewStore.getState();
    if (!touring || !tour || !ui.tour.playing) return;
    const c = clock.current;
    c.time = Math.min(tour.duration, c.time + Math.min(delta, 0.1) * ui.tour.speed);
    c.sinceReport += delta;
    const ended = c.time >= tour.duration;
    const report = ended || c.sinceReport >= REPORT_EVERY;
    if (report) c.sinceReport = 0;
    show(tour.poseAt(c.time), report);
    if (ended) ui.reportTour({ playing: false, time: tour.duration });
    else invalidate();
  });
  return null;
}
