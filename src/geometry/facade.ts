/**
 * The upper floors of a Moroccan residential building, as plain boxes and flat panels in a local
 * frame: x runs along the front from left to right as seen from the street, y is up from the
 * top of the ground floor, and z points out of the front (the building goes back to -depth).
 * Three bays: left and right are flush, the middle one stands a little forward. Each floor has a
 * wide window with sliding frames behind iron bars in the side bays and a small shuttered window
 * under a grille in the middle. A parapet with five ventilation slots per bay finishes the top.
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

export type PlaneKind = 'big' | 'shutter';

export interface Panel {
  readonly kind: PlaneKind;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  /** Turn about the vertical axis: 0 faces the street, -PI/2 faces left. */
  readonly rotY: number;
  readonly w: number;
  readonly h: number;
}

export interface FacadeInput {
  readonly width: number;
  readonly depth: number;
  readonly floors: number;
  readonly floorHeight: number;
  /** How far the middle bay stands out. */
  readonly protrusion: number;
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
/** The left wall steps in towards the rear: this much narrower with each third of the depth. */
export const LEFT_STEP = 0.2;
const STEPS = 3;

export function buildFacade(input: FacadeInput): Facade {
  const { width, depth, floors, floorHeight: fh, protrusion } = input;
  const parts: Part[] = [];
  const panels: Panel[] = [];
  const box = (kind: PartKind, x: number, y: number, z: number, w: number, h: number, d: number, detail = false) =>
    parts.push({ kind, x, y, z, w, h, d, ...(detail ? { detail } : {}) });
  const bayW = width / 3;
  const top = floors * fh;

  for (let bay = 0; bay < 3; bay++) {
    const cx = -width / 2 + bayW * (bay + 0.5);
    const zf = bay === 1 ? protrusion : 0;
    const big = bay !== 1;
    const ww = big ? Math.min(2.5, bayW - 0.5) : Math.min(1.6, bayW - 0.9);
    const wh = big ? 1.55 : 1.1;
    const sill = big ? 0.95 : 1.15;
    for (let f = 0; f < floors; f++) {
      const y0 = f * fh;
      // The wall behind the recess, then the four pieces framing the opening.
      for (const seg of segments(depth, zf - RECESS, bay === 0)) {
        box('stucco', cx + seg.inset / 2, y0 + fh / 2, (seg.z0 + seg.z1) / 2, bayW - seg.inset, fh, seg.z0 - seg.z1);
      }
      box('stucco', cx, y0 + sill / 2, zf - RECESS / 2, bayW, sill, RECESS);
      const above = fh - sill - wh;
      box('stucco', cx, y0 + sill + wh + above / 2, zf - RECESS / 2, bayW, above, RECESS);
      const side = (bayW - ww) / 2;
      for (const s of [-1, 1]) box('stucco', cx + s * (ww / 2 + side / 2), y0 + sill + wh / 2, zf - RECESS / 2, side, wh, RECESS);

      const pz = zf - RECESS + 0.01;
      const wy = y0 + sill + wh / 2;
      panels.push({ kind: big ? 'big' : 'shutter', x: cx, y: wy, z: pz, rotY: 0, w: ww, h: wh });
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
  }

  // Roof slab, and a plain parapet on the sides and the back, following the steps of the left wall.
  const low = PARAPET[2]!;
  const rearInset = LEFT_STEP * (STEPS - 1);
  for (const seg of segments(depth, protrusion, true)) {
    const zc = (seg.z0 + seg.z1) / 2;
    const len = seg.z0 - seg.z1;
    box('slab', seg.inset / 2, top - 0.04, zc, width - seg.inset, 0.1, len);
    box('stucco', -width / 2 + seg.inset + PARAPET_THICKNESS / 2, top + low / 2, zc, PARAPET_THICKNESS, low, len);
  }
  box('stucco', width / 2 - PARAPET_THICKNESS / 2, top + low / 2, (protrusion - depth) / 2, PARAPET_THICKNESS, low, depth + protrusion);
  box('stucco', rearInset / 2, top + low / 2, -depth + PARAPET_THICKNESS / 2, width - rearInset, low, PARAPET_THICKNESS);
  box('coping', rearInset / 2, top + low - 0.02, -depth + PARAPET_THICKNESS / 2, width - rearInset + 0.02, 0.04, PARAPET_THICKNESS + 0.08);

  // Left side: three columns of small square windows per floor, beige shutters behind iron.
  const columns = 3;
  for (let f = 0; f < floors; f++) {
    for (let c = 0; c < columns; c++) {
      const z = -depth * ((c + 0.5) / columns);
      const y = f * fh + 1.6;
      const x = -width / 2 + LEFT_STEP * Math.min(STEPS - 1, Math.floor(((fromFront(depth, z)) * STEPS) / depth)) - 0.012;
      box('frame', x, y, z, 0.04, 0.72, 0.72, true);
      panels.push({ kind: 'shutter', x: x - 0.025, y, z, rotY: -Math.PI / 2, w: 0.62, h: 0.62 });
      for (let i = 0; i < 5; i++) box('iron', x - 0.04, y, z - 0.25 + i * 0.125, 0.02, 0.66, 0.014, true);
      box('iron', x - 0.04, y + 0.3, z, 0.02, 0.014, 0.62, true);
      box('iron', x - 0.04, y - 0.3, z, 0.02, 0.014, 0.62, true);
    }
  }
  return { parts, panels, height: top + PARAPET[0]! };
}

type Box = (kind: PartKind, x: number, y: number, z: number, w: number, h: number, d: number, detail?: boolean) => unknown;

/** Frames, bars and slats in front of a window panel; drawn only when there is no photo of it. */
/** Depth fraction measured from the front face (z is 0 at the front, -depth at the back). */
function fromFront(depth: number, z: number): number {
  return Math.min(depth, Math.max(0, -z));
}

/** The depth split into thirds from the front; the left wall steps in by LEFT_STEP at each one after the first. */
function segments(depth: number, front: number, stepped: boolean): { z0: number; z1: number; inset: number }[] {
  if (!stepped) return [{ z0: front, z1: -depth, inset: 0 }];
  const out = [];
  for (let i = 0; i < STEPS; i++) {
    out.push({ z0: i === 0 ? front : (-depth * i) / STEPS, z1: (-depth * (i + 1)) / STEPS, inset: LEFT_STEP * i });
  }
  return out;
}

function windowDetails(box: Box, big: boolean, cx: number, bottom: number, z: number, w: number, h: number) {
  const t = 0.05;
  if (big) {
    box('frame', cx, bottom + h / 2, z, w, t, 0.05, true);
    box('frame', cx, bottom, z, w, t, 0.05, true);
    box('frame', cx, bottom + h, z, w, t, 0.05, true);
    box('frame', cx, bottom + h * 0.66, z, w, t, 0.05, true);
    for (const s of [-1, 0, 1]) box('frame', cx + s * (w / 2 - t / 2) * (s === 0 ? 0 : 1), bottom + h / 2, z, t, h, 0.05, true);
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
