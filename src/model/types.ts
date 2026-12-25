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

export type OpeningKind = 'door' | 'window';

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
  /** Door swing side: which face of the wall the leaf opens towards. */
  readonly flip: boolean;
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
}

export interface Plan {
  readonly version: 1;
  readonly name: string;
  readonly nodes: Readonly<Record<Id, PlanNode>>;
  readonly walls: Readonly<Record<Id, Wall>>;
  readonly openings: Readonly<Record<Id, Opening>>;
  readonly roomNames: Readonly<Record<string, string>>;
  readonly settings: PlanSettings;
  readonly underlay: Underlay | null;
}
