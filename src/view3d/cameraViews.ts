import { findRooms } from '../geometry/rooms';
import { centroid } from '../geometry/vec';
import { openingCenter } from '../model/openings';
import type { Plan } from '../model/types';
import type { Selection } from '../store/planStore';
import { boundsOf } from '../editor2d/viewport';
import { frameScene, planBounds } from './sceneBounds';

export type CameraView = 'overview' | 'top' | 'front' | 'inside' | 'focus';

export const CAMERA_VIEWS: { id: CameraView; label: string; title: string }[] = [
  { id: 'overview', label: 'Overview', title: 'Three-quarter view of the whole plan' },
  { id: 'top', label: 'Top', title: 'Straight down, like the plan' },
  { id: 'front', label: 'Front', title: 'Facing the façade' },
  { id: 'inside', label: 'Inside', title: 'Eye level, standing at the entrance' },
  { id: 'focus', label: 'Focus', title: 'Close-up on the selected element' },
];

type V3 = [number, number, number];

export interface CameraPose {
  camera: V3;
  target: V3;
  /** Vertical field of view in degrees. */
  fov: number;
}

/** Eye height of a standing adult. */
export const EYE_HEIGHT = 1.6;
const AERIAL_FOV = 40;
const INSIDE_FOV = 62;

interface Extent {
  cx: number;
  cz: number;
  halfW: number;
  halfD: number;
  maxZ: number;
  height: number;
}

/** Extent of everything to see, or of the building only (for standing inside it). */
function extent(plan: Plan, buildingOnly = false): Extent {
  const b = (buildingOnly && boundsOf(Object.values(plan.nodes))) || planBounds(plan);
  return {
    cx: (b.minX + b.maxX) / 2,
    cz: (b.minY + b.maxY) / 2,
    halfW: Math.max(1, (b.maxX - b.minX) / 2),
    halfD: Math.max(1, (b.maxY - b.minY) / 2),
    maxZ: b.maxY,
    // The residential floors count too, so the front view shows the whole facade.
    height: Math.max(3, ...Object.values(plan.walls).map((w) => (w.elevation ?? 0) + w.height)) + (plan.settings.upper?.on ? plan.settings.upper.floors * plan.settings.upper.floorHeight + 0.8 : 0),
  };
}

const tanHalf = (fovDeg: number) => Math.tan((fovDeg * Math.PI) / 360);

/** Distance at which a box of half-sizes (hw across, hh up) fills the view. */
function fitDistance(hw: number, hh: number, aspect: number, fov: number) {
  const v = tanHalf(fov);
  return Math.max(hh / v, hw / (v * aspect)) * 1.1;
}

/** Centre and size of the selected element, for the focus view; null when nothing is selected. */
export function selectionFocus(plan: Plan, selection: Selection): { center: V3; radius: number } | null {
  switch (selection?.kind) {
    case 'item': {
      const i = plan.items[selection.id];
      return i ? { center: [i.x, i.elevation + i.height / 2, i.y], radius: Math.hypot(i.width, i.depth, i.height) / 2 } : null;
    }
    case 'wall': {
      const w = plan.walls[selection.id];
      const a = w && plan.nodes[w.a];
      const b = w && plan.nodes[w.b];
      if (!w || !a || !b) return null;
      return { center: [(a.x + b.x) / 2, w.height / 2, (a.y + b.y) / 2], radius: Math.hypot(b.x - a.x, b.y - a.y, w.height) / 2 };
    }
    case 'opening': {
      const o = plan.openings[selection.id];
      if (!o || !plan.walls[o.wallId]) return null;
      const c = openingCenter(plan, o);
      return { center: [c.x, o.sill + o.height / 2, c.y], radius: Math.hypot(o.width, o.height) / 2 };
    }
    case 'room': {
      const room = findRooms(plan).find((r) => r.key === selection.id);
      if (!room) return null;
      const c = centroid(room.inner);
      return { center: [c.x, 0.5, c.y], radius: Math.sqrt(room.area) / 1.4 };
    }
    default:
      return null;
  }
}

/**
 * Camera position, target and lens for a named view. The plan's front (façade side) is +z,
 * where the default three-quarter view also looks from.
 */
export function viewPose(plan: Plan, view: CameraView, aspect: number, selection: Selection = null): CameraPose {
  const e = extent(plan);
  switch (view) {
    case 'top': {
      const d = fitDistance(e.halfW, e.halfD, aspect, AERIAL_FOV) + e.height;
      // A hair of z offset keeps the orbit controls' up direction well defined.
      return { camera: [e.cx, d, e.cz + 0.01], target: [e.cx, 0, e.cz], fov: AERIAL_FOV };
    }
    case 'front': {
      const d = fitDistance(e.halfW, e.height / 2 + 1, aspect, AERIAL_FOV) + e.halfD;
      const target: V3 = [e.cx, e.height * 0.4, e.cz];
      return { camera: [e.cx, target[1] + d * 0.22, e.cz + d], target, fov: AERIAL_FOV };
    }
    case 'inside': {
      // Just inside the façade, looking down the length of the space.
      const room = extent(plan, true);
      const z = room.maxZ - Math.min(1.5, room.halfD * 0.3);
      return { camera: [room.cx, EYE_HEIGHT, z], target: [room.cx, EYE_HEIGHT - 0.25, room.cz - room.halfD * 0.4], fov: INSIDE_FOV };
    }
    case 'focus': {
      const focus = selectionFocus(plan, selection);
      if (focus) {
        const d = Math.max(1.2, focus.radius * 3.2);
        const [x, y, z] = focus.center;
        return { camera: [x - d * 0.45, y + d * 0.55, z + d * 0.75], target: focus.center, fov: AERIAL_FOV };
      }
      break;
    }
    case 'overview':
      break;
  }
  const frame = frameScene(plan, aspect, AERIAL_FOV);
  return { camera: frame.camera, target: frame.target, fov: AERIAL_FOV };
}
