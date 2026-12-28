import { create } from 'zustand';
import type { SizeSide } from '../geometry/itemSize';
import type { Side } from '../geometry/clearance';
import type { MeasureHit } from '../geometry/measure';
import type { Guide } from '../geometry/guides';
import type { Hit } from '../geometry/hitTest';
import type { SnapKind } from '../geometry/snap';
import { DEFAULT_ANCHOR, type ResizeAnchor } from '../model/items';
import type { Id, Vec2 } from '../model/types';
import type { Viewport } from './viewport';

/** Transient 2D-editor state (never saved, never in undo history). */
export interface EditorState {
  viewport: Viewport;
  /** Snapped cursor position in plan coordinates. */
  cursor: Vec2 | null;
  snapKind: SnapKind;
  /** Wall tool: start of the segment being drawn. */
  chainStart: Vec2 | null;
  /** AutoCAD-style typed length while drawing. */
  typed: string;
  hover: Hit;
  /** Door/window tool: where the opening would be placed. */
  ghost: { wallId: Id; offset: number } | null;
  /** Where a door or window would go with no wall under the cursor: it brings its own short wall. */
  looseGhost: Vec2 | null;
  /** Calibration: picked points, and the segment awaiting a real distance. */
  calibration: Vec2[];
  /** Wall whose dimension label is being edited inline. */
  editingWall: Id | null;
  /** Side of the selected object whose distance to the wall is being typed. */
  editingClearance: Side | null;
  /** Which of the selected object's own dimensions is being typed in 2D. */
  editingSize: SizeSide | null;
  /** Which side of an object stays put when its width, depth or height is changed. */
  anchor: ResizeAnchor;
  /** Object being cropped with edge handles (opened by double-clicking it). */
  cropItem: Id | null;
  /** Sinks the user said no to, so the question is not asked again. */
  cutDeclined: readonly Id[];
  /** Measure tool: the two things picked so far. */
  measure: { first: MeasureHit | null; second: MeasureHit | null };
  /** Drag rectangle (plan coordinates) while selecting several things with Shift-drag. */
  marquee: { a: Vec2; b: Vec2 } | null;
  /** Smart alignment guides shown while dragging an object. */
  guides: Guide[];
  /** Short message shown over the canvas (e.g. why an object does not move). */
  notice: string | null;
  showDimensions: boolean;
  /** Screens' viewing zones and which seats can watch one. */
  showTv: boolean;
  /** Library drag in progress: catalog type and pointer position (client pixels). */
  dragging: { type: string; x: number; y: number } | null;
  /** Incremented to ask the 2D view to fit the plan on screen. */
  fitNonce: number;
  /** A block just drawn: its panel focuses the height so it can be typed at once (extrude). */
  extrudeItem: Id | null;
  patch: (patch: Partial<Omit<EditorState, 'patch' | 'resetTransient'>>) => void;
  resetTransient: () => void;
}

export const useEditorStore = create<EditorState>()((set) => ({
  viewport: { scale: 60, ox: 0, oy: 0 },
  cursor: null,
  snapKind: 'none',
  chainStart: null,
  typed: '',
  hover: { kind: 'none' },
  ghost: null,
  looseGhost: null,
  calibration: [],
  editingWall: null,
  editingClearance: null,
  editingSize: null,
  anchor: DEFAULT_ANCHOR,
  cropItem: null,
  cutDeclined: [],
  measure: { first: null, second: null },
  marquee: null,
  guides: [],
  notice: null,
  showDimensions: true,
  showTv: false,
  dragging: null,
  fitNonce: 0,
  extrudeItem: null,
  patch: (patch) => set(patch),
  resetTransient: () =>
    set({ chainStart: null, typed: '', ghost: null, looseGhost: null, calibration: [], editingWall: null, editingClearance: null, editingSize: null, marquee: null, measure: { first: null, second: null }, cropItem: null, guides: [] }),
}));
