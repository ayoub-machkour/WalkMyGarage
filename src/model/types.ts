import type { FloorFinish } from './finishes';

/** All lengths are in metres. Plan coordinates: x to the right, y downward (screen). */

export type Id = string;

export interface Vec2 {
  readonly x: number;
  readonly y: number;
}

export interface PlanNode {
  readonly id: Id;
  readonly x: number;
  readonly y: number;
}

export interface Wall {
  readonly id: Id;
  /** Start node id. */
  readonly a: Id;
  /** End node id. */
  readonly b: Id;
  readonly thickness: number;
  readonly height: number;
}

export type ShutterInfill = 'none' | 'glass' | 'door';

/** `shutter` is a motorised metal roller door (garage / shop front). */
export type OpeningKind = 'door' | 'window' | 'shutter';

export interface Opening {
  readonly id: Id;
  readonly wallId: Id;
  readonly kind: OpeningKind;
  /** Distance from the wall's start node to the opening centre, along the wall. */
  readonly offset: number;
  readonly width: number;
  readonly height: number;
  /** Height of the bottom edge above the floor (0 for doors). */
  readonly sill: number;
  /** Door swing side, or the face a shutter is mounted on. */
  readonly flip: boolean;
  /** Shutters: rolled down (hides the inside) or rolled up into the box. */
  readonly closed: boolean;
  /** Shutters: what fills the opening behind the curtain (shop front). */
  readonly infill: ShutterInfill;
}

/** A placed object: structural column, stairs or furniture (see the catalog). */
export interface Item {
  readonly id: Id;
  /** Catalog key, e.g. "column", "chair", "espresso-machine". */
  readonly type: string;
  /** Centre in plan coordinates. */
  readonly x: number;
  readonly y: number;
  /** Rotation in radians, clockwise on screen. */
  readonly rotation: number;
  readonly width: number;
  readonly depth: number;
  readonly height: number;
  /** Height of the bottom above the floor (wall-mounted TVs, AC units, cameras). */
  readonly elevation: number;
  /** Locked items cannot be dragged (structural columns are locked by default). */
  readonly locked: boolean;
}

export type CorniceProfile = 'cove' | 'ogee' | 'step' | 'flat';

export interface CorniceSettings {
  readonly exterior: boolean;
  readonly interior: boolean;
  readonly profile: CorniceProfile;
  /** Vertical size of the molding. */
  readonly height: number;
  /** How far the molding projects from the wall face. */
  readonly projection: number;
  readonly color: string;
}

export interface Underlay {
  /** Data URL of the reference image. */
  readonly src: string;
  readonly opacity: number;
  /** Plan position of the image's top-left corner. */
  readonly x: number;
  readonly y: number;
  /** Metres per image pixel. */
  readonly scale: number;
  /** Natural image size in pixels. */
  readonly widthPx: number;
  readonly heightPx: number;
  readonly visible: boolean;
}

export interface PlanSettings {
  readonly defaultWallHeight: number;
  readonly defaultWallThickness: number;
  readonly gridSize: number;
  readonly showRoof: boolean;
  readonly roofThickness: number;
  readonly cornice: CorniceSettings;
  /** Paint colour of all walls. */
  readonly wallColor: string;
  readonly defaultFloor: FloorFinish;
}

export interface Plan {
  readonly version: 1;
  readonly name: string;
  readonly nodes: Readonly<Record<Id, PlanNode>>;
  readonly walls: Readonly<Record<Id, Wall>>;
  readonly openings: Readonly<Record<Id, Opening>>;
  readonly items: Readonly<Record<Id, Item>>;
  readonly roomNames: Readonly<Record<string, string>>;
  /** Floor finish per room key (rooms without one use settings.defaultFloor). */
  readonly roomFloors: Readonly<Record<string, FloorFinish>>;
  readonly settings: PlanSettings;
  readonly underlay: Underlay | null;
}
