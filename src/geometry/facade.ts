/**
 * The upper floors of a Moroccan residential building, as plain boxes and flat panels in a local
 * frame: x runs along the front from left to right as seen from the street, y is up from the
 * top of the ground floor, and z points out of the front (the building goes back to -depth).
 *
 * Front: three bays stepping forward like stairs (left furthest, right closest to the garage front). Each
 * floor has a wide window with sliding frames behind iron bars in the side bays and a small
 * shuttered window under a grille in the middle. A parapet with five ventilation slots per bay
 * finishes the top, `topSpace` above the highest windows.
 * Left side: a front block and a rear block of two columns of small shuttered windows per floor,
 * the stairwell between them set back with one narrow window per half landing, and the rear block
 * stepping in a little more. 3 floors give 12 + 4 = 16 windows. The right side is blind.
 */
export type PartKind = 'stucco' | 'iron' | 'frame' | 'cream' | 'coping' | 'slab';

export interface Part {
  readonly kind: PartKind;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly w: number;
  readonly h: number;
  readonly d: number;
  /** Window dressing that a photograph of the window replaces. */
  readonly detail?: boolean;
}

/** The four kinds of window the owner can resize. */
export type WindowKind = 'big' | 'shutter' | 'side' | 'stair';

export interface Panel {
  readonly kind: WindowKind;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  /** Turn about the vertical axis: 0 faces the street, -PI/2 faces left. */
  readonly rotY: number;
  readonly w: number;
  readonly h: number;
}

export interface WindowSize {
  readonly width: number;
  readonly height: number;
  /** Height of the bottom of the window above its floor. */
  readonly sill: number;
}

export type WindowSizes = Record<WindowKind, WindowSize>;

export interface FacadeInput {
  readonly width: number;
  readonly depth: number;
  readonly floors: number;
  readonly floorHeight: number;
  /** How far the right bay stands out of the ground-floor front: the upper floors overhang it a little. */
  readonly overhang: number;
  /** Each bay to the left of the right one stands this much further out: the bays step like stairs. */
  readonly step: number;
  /** Extra wall between the highest windows and the roof. */
  readonly topSpace: number;
  readonly windows: WindowSizes;
}

export interface Facade {
  readonly parts: Part[];
  readonly panels: Panel[];
  /** Height of the highest parapet above the first upper floor level. */
  readonly height: number;
}

const RECESS = 0.12;
const PARAPET = [0.72, 0.56, 0.4] as const;
const PARAPET_THICKNESS = 0.2;
const SLOTS = 5;
/** Share of the depth taken by the front block, the stairwell and the rear block. */
export const SIDE_ZONES = [0.38, 0.15, 0.47] as const;
/** How far each zone of the left wall is set back from the front block. */
export const SIDE_INSET = [0, 0.35, 0.2] as const;
const TOWER_HEIGHT = 1;
const TOWER_WIDTH = 3;

interface Zone {
  z0: number;
  z1: number;
  inset: number;
}

/** The depth cut into the three zones of the left wall, from the front to the rear. */
export function sideZones(depth: number, front: number): Zone[] {
  const out: Zone[] = [];
  let z = front;
  let used = 0;
  SIDE_ZONES.forEach((share, i) => {
    used += share;
    const z1 = i === SIDE_ZONES.length - 1 ? -depth : -depth * used;
    out.push({ z0: z, z1, inset: SIDE_INSET[i]! });
    z = z1;
  });
  return out;
}

export function buildFacade(input: FacadeInput): Facade {
  const { width, depth, floors, floorHeight: fh, overhang, step, topSpace, windows } = input;
  const zfs = [overhang + 2 * step, overhang + step, overhang] as const;
  const parts: Part[] = [];
  const panels: Panel[] = [];
  const box = (kind: PartKind, x: number, y: number, z: number, w: number, h: number, d: number, detail = false) =>
    parts.push({ kind, x, y, z, w, h, d, ...(detail ? { detail } : {}) });
  const bayW = width / 3;
  const top = floors * fh + topSpace;

  for (let bay = 0; bay < 3; bay++) {
    const cx = -width / 2 + bayW * (bay + 0.5);
    const zf = zfs[bay]!;
    const big = bay !== 1;
    const spec = windows[big ? 'big' : 'shutter'];
    const ww = Math.min(spec.width, bayW - 0.3);
    for (let f = 0; f < floors; f++) {
      const y0 = f * fh;
      // The top floor also carries the space between its windows and the roof.
      const storey = f === floors - 1 ? fh + topSpace : fh;
      const wh = Math.min(spec.height, storey - 0.2);
      const sill = Math.max(0, Math.min(spec.sill, storey - wh - 0.1));
      // The wall behind the recess, then the four pieces framing the opening.
      for (const zone of bay === 0 ? sideZones(depth, zf - RECESS) : [{ z0: zf - RECESS, z1: -depth, inset: 0 }]) {
        box('stucco', cx + zone.inset / 2, y0 + storey / 2, (zone.z0 + zone.z1) / 2, bayW - zone.inset, storey, zone.z0 - zone.z1);
      }
      box('stucco', cx, y0 + sill / 2, zf - RECESS / 2, bayW, sill, RECESS);
      const above = storey - sill - wh;
      box('stucco', cx, y0 + sill + wh + above / 2, zf - RECESS / 2, bayW, above, RECESS);
      const side = (bayW - ww) / 2;
      for (const s of [-1, 1]) box('stucco', cx + s * (ww / 2 + side / 2), y0 + sill + wh / 2, zf - RECESS / 2, side, wh, RECESS);

      const pz = zf - RECESS + 0.01;
      panels.push({ kind: big ? 'big' : 'shutter', x: cx, y: y0 + sill + wh / 2, z: pz, rotY: 0, w: ww, h: wh });
      windowDetails(box, big, cx, y0 + sill, pz, ww, wh);
    }
    // Parapet with its ventilation slots, thin dark coping on top.
    const ph = PARAPET[bay]!;
    const slotW = 0.16;
    const slotBottom = 0.22;
    const slotTop = 0.46;
    const pzc = zf - PARAPET_THICKNESS / 2;
    box('stucco', cx, top + slotBottom / 2, pzc, bayW, slotBottom, PARAPET_THICKNESS);
    box('stucco', cx, top + (slotTop + ph - 0.04) / 2, pzc, bayW, ph - 0.04 - slotTop, PARAPET_THICKNESS);
    const pitch = bayW / (SLOTS + 1.5);
    // Solid between the slots (and at both ends): pairs of edges, slot edges in between.
    const edges = [-bayW / 2];
    for (let i = 0; i < SLOTS; i++) {
      const slotCx = (i - (SLOTS - 1) / 2) * pitch;
      edges.push(slotCx - slotW / 2, slotCx + slotW / 2);
    }
    edges.push(bayW / 2);
    for (let i = 0; i < edges.length; i += 2) {
      const left = edges[i]!;
      const right = edges[i + 1]!;
      box('stucco', cx + (left + right) / 2, top + (slotBottom + slotTop) / 2, pzc, right - left, slotTop - slotBottom, PARAPET_THICKNESS);
    }
    box('coping', cx, top + ph - 0.02, zf - PARAPET_THICKNESS / 2 + 0.02, bayW + 0.02, 0.04, PARAPET_THICKNESS + 0.08);
    // The roof of this bay, flush with the walls so the three bays share one roof.
    for (const zone of bay === 0 ? sideZones(depth, zf) : [{ z0: zf, z1: -depth, inset: 0 }]) {
      box('slab', cx + zone.inset / 2, top - 0.04, (zone.z0 + zone.z1) / 2, bayW - zone.inset, 0.1, zone.z0 - zone.z1);
    }
  }

  // Plain parapet along the right side, the back and the stepped left side, one run joining them.
  const low = PARAPET[2]!;
  for (const zone of sideZones(depth, zfs[0])) {
    const zc = (zone.z0 + zone.z1) / 2;
    box('stucco', -width / 2 + zone.inset + PARAPET_THICKNESS / 2, top + low / 2, zc, PARAPET_THICKNESS, low, zone.z0 - zone.z1);
  }
  box('stucco', width / 2 - PARAPET_THICKNESS / 2, top + low / 2, (zfs[2] - depth) / 2, PARAPET_THICKNESS, low, depth + zfs[2]);
  box('stucco', SIDE_INSET[2]! / 2, top + low / 2, -depth + PARAPET_THICKNESS / 2, width - SIDE_INSET[2]!, low, PARAPET_THICKNESS);
  box('coping', SIDE_INSET[2]! / 2, top + low - 0.02, -depth + PARAPET_THICKNESS / 2, width - SIDE_INSET[2]! + 0.02, 0.04, PARAPET_THICKNESS + 0.08);

  // Small walls join the front parapets across each step, so the top is one closed run.
  for (let i = 0; i < 2; i++) {
    const near = zfs[i + 1]!;
    const far = zfs[i]!;
    const h = Math.min(PARAPET[i]!, PARAPET[i + 1]!);
    const x = -width / 2 + bayW * (i + 1);
    const len = far - near + PARAPET_THICKNESS;
    const zc = (far + near - PARAPET_THICKNESS) / 2;
    box('stucco', x, top + h / 2, zc, PARAPET_THICKNESS, h, len);
    box('coping', x, top + h - 0.02, zc, PARAPET_THICKNESS + 0.08, 0.04, len + 0.08);
  }

  // The stairwell tower rises above the roof, over the set-back middle of the left wall.
  const zones = sideZones(depth, zfs[0]);
  const stair = zones[1]!;
  const towerLen = stair.z0 - stair.z1;
  const towerX = -width / 2 + stair.inset + TOWER_WIDTH / 2;
  box('stucco', towerX, top + TOWER_HEIGHT / 2, (stair.z0 + stair.z1) / 2, TOWER_WIDTH, TOWER_HEIGHT, towerLen);
  box('coping', towerX, top + TOWER_HEIGHT + 0.03, (stair.z0 + stair.z1) / 2, TOWER_WIDTH + 0.12, 0.06, towerLen + 0.12);

  // Left side: small shuttered windows in the front and rear blocks, narrow stair windows between.
  const [front, , rear] = zones as [Zone, Zone, Zone];
  const small = windows.side;
  for (let f = 0; f < floors; f++) {
    for (const zone of [front, rear]) {
      for (const share of [0.27, 0.73]) {
        sideWindow(box, panels, 'side', -width / 2 + zone.inset, f * fh + small.sill, zone.z0 + (zone.z1 - zone.z0) * share, small.width, small.height);
      }
    }
  }
  // Stair windows sit on the half landings: one more than there are floors, from just under
  // the roof down to the first landing, evenly spread.
  const st = windows.stair;
  const highest = Math.max(1, top - 1.1 - st.height);
  const lowest = Math.min(highest, 0.8);
  for (let i = 0; i <= floors; i++) {
    const bottom = floors === 0 ? highest : highest - (i * (highest - lowest)) / floors;
    sideWindow(box, panels, 'stair', -width / 2 + stair.inset, bottom, (stair.z0 + stair.z1) / 2, st.width, st.height);
  }
  return { parts, panels, height: top + PARAPET[0]! };
}

type Box = (kind: PartKind, x: number, y: number, z: number, w: number, h: number, d: number, detail?: boolean) => unknown;

/** A shuttered window on the left wall: frame, panel facing left, and a grille. */
function sideWindow(box: Box, panels: Panel[], kind: 'side' | 'stair', wallX: number, bottom: number, z: number, w: number, h: number) {
  const x = wallX - 0.012;
  const y = bottom + h / 2;
  box('frame', x, y, z, 0.04, h + 0.1, w + 0.1, true);
  panels.push({ kind, x: x - 0.025, y, z, rotY: -Math.PI / 2, w, h });
  const bars = Math.max(3, Math.round(w / 0.14));
  for (let i = 0; i <= bars; i++) box('iron', x - 0.04, y, z - w / 2 + (w * i) / bars, 0.02, h, 0.014, true);
  box('iron', x - 0.04, y + h / 2 - 0.02, z, 0.02, 0.014, w, true);
  box('iron', x - 0.04, y - h / 2 + 0.02, z, 0.02, 0.014, w, true);
}

/** Frames, bars and slats in front of a window panel; drawn only when there is no photo of it. */
function windowDetails(box: Box, big: boolean, cx: number, bottom: number, z: number, w: number, h: number) {
  const t = 0.05;
  if (big) {
    box('frame', cx, bottom, z, w, t, 0.05, true);
    box('frame', cx, bottom + h, z, w, t, 0.05, true);
    box('frame', cx, bottom + h * 0.66, z, w, t, 0.05, true);
    for (const s of [-1, 1]) box('frame', cx + s * (w / 2 - t / 2), bottom + h / 2, z, t, h, 0.05, true);
    box('frame', cx, bottom + h / 2, z, t, h, 0.05, true);
    // Iron bars over the lower two thirds.
    const bars = Math.round(w / 0.16);
    for (let i = 0; i <= bars; i++) box('iron', cx - w / 2 + (w * i) / bars, bottom + h * 0.33, z + 0.05, 0.018, h * 0.66, 0.018, true);
    box('iron', cx, bottom + h * 0.66, z + 0.05, w, 0.02, 0.02, true);
    box('iron', cx, bottom + 0.03, z + 0.05, w, 0.02, 0.02, true);
    return;
  }
  // Slatted shutter: horizontal cream slats, with a dark grille in front.
  const slats = 10;
  for (let i = 0; i < slats; i++) box('cream', cx, bottom + h * 0.1 + ((h * 0.85) * i) / (slats - 1), z + 0.01, w - 0.1, 0.07, 0.03, true);
  const bars = Math.round(w / 0.14);
  for (let i = 0; i <= bars; i++) box('iron', cx - w / 2 + 0.03 + ((w - 0.06) * i) / bars, bottom + h / 2, z + 0.05, 0.016, h, 0.016, true);
  box('iron', cx, bottom + 0.03, z + 0.05, w, 0.02, 0.02, true);
  box('iron', cx, bottom + h - 0.03, z + 0.05, w, 0.02, 0.02, true);
}
