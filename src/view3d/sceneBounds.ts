import { boundsOf } from '../editor2d/viewport';
import type { Plan } from '../model/types';

export interface SceneFrame {
  /** Orbit target in world coordinates. */
  target: [number, number, number];
  /** Camera position for a three-quarter view. */
  camera: [number, number, number];
  /** Half-size of the area shadows must cover. */
  radius: number;
}

/** Frame the plan for a pleasant three-quarter view from the front-left. */
export function frameScene(plan: Plan): SceneFrame {
  const b = boundsOf(Object.values(plan.nodes)) ?? { minX: -4, minY: -4, maxX: 4, maxY: 4 };
  const cx = (b.minX + b.maxX) / 2;
  const cz = (b.minY + b.maxY) / 2;
  const size = Math.max(4, b.maxX - b.minX, b.maxY - b.minY);
  const height = Math.max(...Object.values(plan.walls).map((w) => w.height), 3);
  const d = size * 2;
  return {
    target: [cx, height * 0.3, cz],
    camera: [cx - d * 0.55, d * 0.85 + height, cz + d * 0.95],
    radius: size * 0.75 + 2,
  };
}
