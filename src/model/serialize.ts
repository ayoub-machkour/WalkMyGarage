import { DEFAULT_SETTINGS } from './defaults';
import type { Plan } from './types';

export const FILE_FORMAT = 'walkmygarage-plan';

export function serializePlan(plan: Plan): string {
  return JSON.stringify({ format: FILE_FORMAT, plan }, null, 2);
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

function check(condition: boolean, message: string): asserts condition {
  if (!condition) throw new Error(`Invalid plan file: ${message}`);
}

/** Parse and validate a plan file (or a bare plan object); fills missing settings. */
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
  const nodes = body.nodes as Record<string, Record<string, unknown>>;
  for (const [id, n] of Object.entries(nodes)) {
    check(isRecord(n) && n.id === id && isNum(n.x) && isNum(n.y), `bad node ${id}`);
  }
  const walls = body.walls as Record<string, Record<string, unknown>>;
  for (const [id, w] of Object.entries(walls)) {
    check(isRecord(w) && w.id === id, `bad wall ${id}`);
    check(typeof w.a === 'string' && w.a in nodes && typeof w.b === 'string' && w.b in nodes, `wall ${id} references a missing corner`);
    check(isNum(w.thickness) && isNum(w.height), `wall ${id} has bad dimensions`);
  }
  const openings = isRecord(body.openings) ? (body.openings as Record<string, Record<string, unknown>>) : {};
  for (const [id, o] of Object.entries(openings)) {
    check(isRecord(o) && o.id === id && typeof o.wallId === 'string' && o.wallId in walls, `bad opening ${id}`);
  }
  const settings = isRecord(body.settings) ? body.settings : {};
  const cornice = isRecord(settings.cornice) ? settings.cornice : {};
  return {
    ...(body as unknown as Plan),
    name: typeof body.name === 'string' ? body.name : 'Imported plan',
    openings: openings as unknown as Plan['openings'],
    roomNames: isRecord(body.roomNames) ? (body.roomNames as Record<string, string>) : {},
    underlay: isRecord(body.underlay) ? (body.underlay as unknown as Plan['underlay']) : null,
    settings: { ...DEFAULT_SETTINGS, ...settings, cornice: { ...DEFAULT_SETTINGS.cornice, ...cornice } } as Plan['settings'],
  };
}
