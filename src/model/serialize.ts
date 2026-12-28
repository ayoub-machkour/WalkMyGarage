import { DEFAULT_BASE } from './base';
import { DEFAULT_UPPER, DEFAULT_WINDOWS } from './upper';
import { DEFAULT_SETTINGS } from './defaults';
import { isFloorFinish, type FloorFinish } from './finishes';
import { LIMITS } from './limits';
import { parseSurface, type Surface } from './materials';
import type { BaseSlab, CorniceProfile, CorniceSettings, Item, ItemCrop, Opening, Plan, PlanSettings, Underlay, UpperFloors, UpperWindows, UpperWindowSize } from './types';

export const FILE_FORMAT = 'walkmygarage-plan';

export function serializePlan(plan: Plan): string {
  return JSON.stringify({ format: FILE_FORMAT, plan }, null, 2);
}

type Json = Record<string, unknown>;

const isRecord = (v: unknown): v is Json => typeof v === 'object' && v !== null && !Array.isArray(v);
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const PROFILES: readonly CorniceProfile[] = ['ogee', 'cove', 'step', 'flat'];
/** Only inline raster images: a plan file must never make the browser fetch a URL. */
const IMAGE_DATA_URL = /^data:image\/(png|jpeg|webp|gif|bmp);base64,[a-z0-9+/=\s]+$/i;
const HEX_COLOR = /^#[0-9a-f]{6}$/i;

function check(condition: boolean, message: string): asserts condition {
  if (!condition) throw new Error(`Invalid plan file: ${message}`);
}

/** Number within [min, max], else the fallback. */
const num = (v: unknown, fallback: number, min: number, max: number) => (isNum(v) && v >= min && v <= max ? v : fallback);
const bool = (v: unknown, fallback: boolean) => (typeof v === 'boolean' ? v : fallback);

/** `{ surface }` when the raw value is a valid surface, else nothing (the field stays absent). */
/** A stair step count from a file: a whole number in the allowed range, otherwise ignored. */
function withSteps(raw: unknown): { steps?: number } {
  return typeof raw === 'number' && Number.isInteger(raw) && raw >= 2 && raw <= 60 ? { steps: raw } : {};
}

function withCrop(raw: unknown): { crop?: ItemCrop } {
  if (!isRecord(raw)) return {};
  const side = (v: unknown) => (isNum(v) && v > 0 && v < 100 ? v : 0);
  const crop = { left: side(raw.left), right: side(raw.right), back: side(raw.back), front: side(raw.front) };
  return Object.values(crop).some((v) => v > 0) ? { crop } : {};
}

function withInner(raw: unknown): { inner?: Surface } {
  const inner = parseSurface(raw);
  return inner ? { inner } : {};
}

function withSurface(raw: unknown): { surface?: Surface } {
  const surface = parseSurface(raw);
  return surface ? { surface } : {};
}

function parseCornice(raw: unknown): CorniceSettings {
  const c = isRecord(raw) ? raw : {};
  const d = DEFAULT_SETTINGS.cornice;
  return {
    exterior: bool(c.exterior, d.exterior),
    interior: bool(c.interior, d.interior),
    profile: PROFILES.includes(c.profile as CorniceProfile) ? (c.profile as CorniceProfile) : d.profile,
    height: num(c.height, d.height, 0.01, 5),
    projection: num(c.projection, d.projection, 0.01, 5),
    color: typeof c.color === 'string' && HEX_COLOR.test(c.color) ? c.color : d.color,
  };
}

function parseBase(raw: unknown): { base?: BaseSlab } {
  if (!isRecord(raw)) return {};
  const d = DEFAULT_BASE;
  return {
    base: {
      on: bool(raw.on, false),
      thickness: num(raw.thickness, d.thickness, 0.02, 5),
      left: num(raw.left, d.left, 0, 50),
      right: num(raw.right, d.right, 0, 50),
      top: num(raw.top, d.top, 0, 50),
      bottom: num(raw.bottom, d.bottom, 0, 50),
      color: typeof raw.color === 'string' && HEX_COLOR.test(raw.color) ? raw.color : d.color,
    },
  };
}

function parseWindow(raw: unknown, d: UpperWindowSize): UpperWindowSize {
  const r = isRecord(raw) ? raw : {};
  return { width: num(r.width, d.width, 0.3, 4), height: num(r.height, d.height, 0.3, 3), sill: num(r.sill, d.sill, 0, 2.5) };
}

function parseWindows(raw: unknown): UpperWindows {
  const r = isRecord(raw) ? raw : {};
  const d = DEFAULT_WINDOWS;
  return { big: parseWindow(r.big, d.big), shutter: parseWindow(r.shutter, d.shutter), side: parseWindow(r.side, d.side), stair: parseWindow(r.stair, d.stair) };
}

function parseUpper(raw: unknown): { upper?: UpperFloors } {
  if (!isRecord(raw)) return {};
  const d = DEFAULT_UPPER;
  return {
    upper: {
      on: bool(raw.on, false),
      floors: Math.round(num(raw.floors, d.floors, 1, 8)),
      floorHeight: num(raw.floorHeight, d.floorHeight, 2.4, 5),
      protrusion: num(raw.protrusion, d.protrusion, 0, 1.5),
      overhang: num(raw.overhang, d.overhang, 0, 2),
      foot: bool(raw.foot, false),
      topSpace: num(raw.topSpace, d.topSpace, 0, 4),
      color: typeof raw.color === 'string' && HEX_COLOR.test(raw.color) ? raw.color : d.color,
      windows: parseWindows(raw.windows),
    },
  };
}

function parseSettings(raw: unknown): PlanSettings {
  const s = isRecord(raw) ? raw : {};
  const d = DEFAULT_SETTINGS;
  return {
    defaultWallHeight: num(s.defaultWallHeight, d.defaultWallHeight, 0.3, 20),
    defaultWallThickness: num(s.defaultWallThickness, d.defaultWallThickness, 0.05, 2),
    // Plans saved before the 1 cm grid used the old 10 cm default: they get the finer one too.
    gridSize: s.gridSize === 0.1 ? d.gridSize : num(s.gridSize, d.gridSize, 0.01, 1),
    showRoof: bool(s.showRoof, d.showRoof),
    roofThickness: num(s.roofThickness, d.roofThickness, 0.02, 2),
    cornice: parseCornice(s.cornice),
    // Older files only had a paint colour.
    wallSurface:
      parseSurface(s.wallSurface) ??
      (typeof s.wallColor === 'string' && HEX_COLOR.test(s.wallColor) ? { material: 'paint', color: s.wallColor } : d.wallSurface),
    defaultFloor: isFloorFinish(s.defaultFloor) ? s.defaultFloor : d.defaultFloor,
    ...parseBase(s.base),
    ...parseUpper(s.upper),
  };
}

function parseUnderlay(raw: unknown): Underlay | null {
  if (!isRecord(raw)) return null;
  const { src, x, y, scale, widthPx, heightPx, opacity, visible } = raw;
  if (typeof src !== 'string' || !IMAGE_DATA_URL.test(src)) return null;
  if (![x, y, scale, widthPx, heightPx].every(isNum) || !((scale as number) > 0)) return null;
  return {
    src,
    x: x as number,
    y: y as number,
    scale: scale as number,
    widthPx: widthPx as number,
    heightPx: heightPx as number,
    opacity: num(opacity, 0.5, 0, 1),
    visible: bool(visible, true),
  };
}

function parseOpening(id: string, o: unknown, wallIds: ReadonlySet<string>): Opening {
  check(isRecord(o) && o.id === id && typeof o.wallId === 'string' && wallIds.has(o.wallId), `bad opening ${id}`);
  check(o.kind === 'door' || o.kind === 'window' || o.kind === 'shutter', `opening ${id} has an unknown kind`);
  check([o.offset, o.width, o.height, o.sill].every(isNum), `opening ${id} has bad dimensions`);
  const sized = (v: unknown) => (v as number) > 0 && (v as number) <= LIMITS.openingSize;
  check(sized(o.width) && sized(o.height) && (o.sill as number) >= 0 && (o.sill as number) <= LIMITS.openingSize, `opening ${id} has bad dimensions`);
  return {
    id,
    wallId: o.wallId,
    kind: o.kind,
    offset: o.offset as number,
    width: o.width as number,
    height: o.height as number,
    sill: o.sill as number,
    flip: bool(o.flip, false),
    hingeAtEnd: bool(o.hingeAtEnd, false),
    openAngle: num(o.openAngle, 0, 0, 180),
    closed: bool(o.closed, false),
    infill: o.infill === 'glass' || o.infill === 'door' ? o.infill : 'none',
    ...(o.rollerBox === false ? { rollerBox: false } : {}),
    ...withSurface(o.surface),
  };
}

function parseItem(id: string, raw: unknown): Item {
  check(isRecord(raw) && raw.id === id && typeof raw.type === 'string' && raw.type.length <= 60, `bad item ${id}`);
  const { x, y, rotation, width, depth, height, elevation } = raw;
  check([x, y, rotation, width, depth, height, elevation].every(isNum), `item ${id} has bad dimensions`);
  const sized = (v: unknown) => (v as number) > 0 && (v as number) <= LIMITS.itemSize;
  check(sized(width) && sized(depth) && sized(height), `item ${id} has bad dimensions`);
  check((elevation as number) >= 0 && (elevation as number) <= LIMITS.itemElevation, `item ${id} has a bad elevation`);
  return {
    id,
    type: raw.type,
    x: x as number,
    y: y as number,
    rotation: rotation as number,
    width: width as number,
    depth: depth as number,
    height: height as number,
    elevation: Math.max(0, elevation as number),
    locked: bool(raw.locked, false),
    ...withSteps(raw.steps),
    ...withCrop(raw.crop),
    ...(typeof raw.cutInto === 'string' && raw.cutInto.length <= 80 ? { cutInto: raw.cutInto } : {}),
    ...withSurface(raw.surface),
  };
}

/** Parse and strictly validate a plan file (or a bare plan object). */
export function parsePlan(text: string): Plan {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new Error('Invalid plan file: not valid JSON');
  }
  const body = isRecord(raw) && raw.format === FILE_FORMAT ? raw.plan : raw;
  check(isRecord(body), 'missing plan object');
  check(body.version === 1, 'unsupported version');
  check(isRecord(body.nodes) && isRecord(body.walls), 'missing nodes or walls');

  const nodes: Plan['nodes'] = {};
  for (const [id, n] of Object.entries(body.nodes)) {
    check(isRecord(n) && n.id === id && isNum(n.x) && isNum(n.y), `bad node ${id}`);
    (nodes as Record<string, unknown>)[id] = { id, x: n.x, y: n.y };
  }
  const walls: Plan['walls'] = {};
  for (const [id, w] of Object.entries(body.walls)) {
    check(isRecord(w) && w.id === id, `bad wall ${id}`);
    check(typeof w.a === 'string' && w.a in nodes && typeof w.b === 'string' && w.b in nodes && w.a !== w.b, `wall ${id} references a missing corner`);
    check(isNum(w.thickness) && w.thickness > 0 && isNum(w.height) && w.height > 0, `wall ${id} has bad dimensions`);
    (walls as Record<string, unknown>)[id] = { id, a: w.a, b: w.b, thickness: w.thickness, height: w.height, ...(isNum(w.elevation) && w.elevation > 0 && w.elevation <= 20 ? { elevation: w.elevation } : {}), ...(w.locked === true ? { locked: true } : {}), ...(w.stub === true ? { stub: true } : {}), ...(w.stub === true && w.stubShown === true ? { stubShown: true } : {}), ...withSurface(w.surface), ...withInner(w.inner) };
  }
  const wallIds = new Set(Object.keys(walls));
  const openings: Record<string, Opening> = {};
  for (const [id, o] of Object.entries(isRecord(body.openings) ? body.openings : {})) {
    openings[id] = parseOpening(id, o, wallIds);
  }
  const items: Record<string, Item> = {};
  for (const [id, item] of Object.entries(isRecord(body.items) ? body.items : {})) items[id] = parseItem(id, item);
  const roomNames: Record<string, string> = {};
  for (const [key, name] of Object.entries(isRecord(body.roomNames) ? body.roomNames : {})) {
    if (typeof name === 'string') roomNames[key] = name.slice(0, 80);
  }
  const roomFloors: Record<string, FloorFinish> = {};
  for (const [key, finish] of Object.entries(isRecord(body.roomFloors) ? body.roomFloors : {})) {
    if (isFloorFinish(finish)) roomFloors[key] = finish;
  }
  return {
    version: 1,
    name: typeof body.name === 'string' ? body.name.slice(0, 120) : 'Imported plan',
    nodes,
    walls,
    openings,
    items,
    roomNames,
    roomFloors,
    settings: parseSettings(body.settings),
    underlay: parseUnderlay(body.underlay),
  };
}
