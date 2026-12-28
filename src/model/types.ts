import type { FloorFinish } from './finishes';
import type { Surface } from './materials';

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
  /** Distance from the floor to the bottom of the wall (0 = standing on the floor); the top is at `elevation + height`. */
  readonly elevation?: number;
  /** Own material; walls without one use the plan's wall material and colour. */
  readonly surface?: Surface;
  /** Own material of the inside face; absent means the same as `surface`, so outside and inside can differ. */
  readonly inner?: Surface;
  /** Fixed: cannot be moved, resized, rewired or deleted until unlocked. */
  readonly locked?: boolean;
  /** Made only to hold a door, window or garage door dropped on empty ground; goes away with its last opening. */
  readonly stub?: boolean;
  /** A stub wall is hidden in 3D unless this is set. */
  readonly stubShown?: boolean;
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
  /** Doors: hinge at the wall-end side of the opening instead of the wall-start side. */
  readonly hingeAtEnd: boolean;
  /** Doors: how far the leaf stands open in 3D, in degrees (0 closed, up to 180). */
  readonly openAngle: number;
  /** Shutters: rolled down (hides the inside) or rolled up into the box. */
  readonly closed: boolean;
  /** Shutters: what fills the opening behind the curtain (shop front). */
  readonly infill: ShutterInfill;
  /** Shutters: the roller box (head) above the opening; shown unless set to false. */
  readonly rollerBox?: boolean;
  /** Material of the main part: door leaf, window frame, shutter curtain. */
  readonly surface?: Surface;
}

/** Metres cut away from each side of an object's box (left and right of its width, back and front of its depth). */
export interface ItemCrop {
  readonly left: number;
  readonly right: number;
  readonly back: number;
  readonly front: number;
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
  /** Stairs only: number of steps. Without it, one step about every 17.5 cm of height. */
  readonly steps?: number;
  /** Parts of the object cut away; the rest keeps its place and size. */
  readonly crop?: ItemCrop;
  /** Sinks: the block this one is cut into (a through hole the shape of the sink). */
  readonly cutInto?: Id;
  /** Replaces the model's own materials when set (e.g. a glass table, a marble column). */
  readonly surface?: Surface;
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
  /** Material of every wall that has no material of its own. */
  readonly wallSurface: Surface;
  readonly defaultFloor: FloorFinish;
  /** The slab the whole building stands on; absent means none. */
  readonly base?: BaseSlab;
  /** Residential floors standing on the ground-floor building; absent means none. */
  readonly upper?: UpperFloors;
}

/** The floors above the garage, drawn like the real building: stucco, shuttered windows, iron grilles, a slotted parapet. */
export interface UpperFloors {
  readonly on: boolean;
  readonly floors: number;
  readonly floorHeight: number;
  /** How much further out each bay stands than the one to its right: the three front bays step like stairs (m). */
  readonly protrusion: number;
  /** How far the right (least forward) bay overhangs the ground-floor front (m). */
  readonly overhang: number;
  /** Dark plinth and weathered band at the foot of the ground-floor west walls. */
  readonly foot: boolean;
  /** Stucco colour. */
  readonly color: string;
  /** Extra wall between the highest windows and the roof (m). */
  readonly topSpace: number;
  /** Sizes of the four kinds of window. */
  readonly windows: UpperWindows;
}

export interface UpperWindowSize {
  readonly width: number;
  readonly height: number;
  /** Bottom of the window above its floor (the stair windows are placed by the program). */
  readonly sill: number;
}

/** Big sliding windows (side bays), the small shuttered one (middle bay), the small ones on the left side, the stairwell ones. */
export interface UpperWindows {
  readonly big: UpperWindowSize;
  readonly shutter: UpperWindowSize;
  readonly side: UpperWindowSize;
  readonly stair: UpperWindowSize;
}

/** The ground slab under the building: its top is the floor level, it extends past the walls by the margins. */
export interface BaseSlab {
  readonly on: boolean;
  /** Thickness below the floor level (m). */
  readonly thickness: number;
  /** How far it extends past the outermost walls on each side (m). */
  readonly left: number;
  readonly right: number;
  readonly top: number;
  readonly bottom: number;
  readonly color: string;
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
