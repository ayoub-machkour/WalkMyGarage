import { boundsOf, type Bounds } from '../editor2d/viewport';
import { itemCorners } from '../model/items';
import type { Plan } from '../model/types';

/** Everything there is to see: walls and furniture, a patio outside the walls included. */
export function planBounds(plan: Plan): Bounds {
  const points = [...Object.values(plan.nodes), ...Object.values(plan.items).flatMap(itemCorners)];
  return boundsOf(points) ?? { minX: -4, minY: -4, maxX: 4, maxY: 4 };
}

export interface SceneFrame {
  /** Orbit target in world coordinates. */
  target: [number, number, number];
  /** Camera position for a three-quarter view. */
  camera: [number, number, number];
  /** Half-size of the area shadows must cover. */
  radius: number;
}

/** Unit direction from the target towards the camera: front-left, from above. */
const VIEW_DIR = (() => {
  const v: [number, number, number] = [-0.45, 0.75, 0.85];
  const len = Math.hypot(...v);
  return v.map((c) => c / len) as [number, number, number];
})();

/**
 * Frame the whole plan for a three-quarter view. The distance fits the plan's
 * bounding sphere inside the narrower of the vertical and horizontal fields of view.
 */
export function frameScene(plan: Plan, aspect = 1, fovDeg = 40): SceneFrame {
  const b = planBounds(plan);
  const cx = (b.minX + b.maxX) / 2;
  const cz = (b.minY + b.maxY) / 2;
  const upper = plan.settings.upper?.on ? plan.settings.upper.floors * plan.settings.upper.floorHeight + 1 : 0;
  const height = Math.max(3, ...Object.values(plan.walls).map((w) => w.height)) + upper;
  const radius = Math.max(3, Math.hypot(b.maxX - b.minX, b.maxY - b.minY, height) / 2);
  const vfov = (fovDeg * Math.PI) / 180;
  const hfov = 2 * Math.atan(Math.tan(vfov / 2) * aspect);
  const distance = (radius / Math.sin(Math.min(vfov, hfov) / 2)) * 0.92;
  const target: [number, number, number] = [cx, height * 0.3, cz];
  return {
    target,
    camera: [cx + VIEW_DIR[0] * distance, target[1] + VIEW_DIR[1] * distance, cz + VIEW_DIR[2] * distance],
    radius: radius + 2,
  };
}
