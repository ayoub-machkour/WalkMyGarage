/**
 * Realistic models (CC0, Poly Haven; see public/models/CREDITS.md), keyed by catalog type.
 * Files are produced by `npm run models` and served from this app's own origin.
 * Types without an entry keep their procedural model.
 */
interface ModelFile {
  file: string;
  /** The source model faces -z; turn it half a turn so its front is +z like the plan's. */
  turn?: boolean;
}

const FILES: Record<string, ModelFile> = {
  chair: { file: 'chair' },
  'bistro-chair': { file: 'bistro-chair' },
  stool: { file: 'stool' },
  armchair: { file: 'armchair' },
  sofa: { file: 'sofa' },
  'table-round': { file: 'table-round' },
  'table-square': { file: 'table-square' },
  'table-long': { file: 'table-square' },
  plant: { file: 'plant' },
  'pendant-lamp': { file: 'pendant-lamp' },
  cctv: { file: 'cctv', turn: true },
  'glass-cabinet': { file: 'glass-cabinet' },
  sideboard: { file: 'sideboard' },
};

export interface RealisticModelRef {
  url: string;
  turn: boolean;
}

export function realisticModel(type: string): RealisticModelRef | null {
  // Own keys only: an item type from a file must not reach Object.prototype members.
  const entry = Object.hasOwn(FILES, type) ? FILES[type] : undefined;
  return entry ? { url: `${import.meta.env.BASE_URL}models/${entry.file}.glb`, turn: !!entry.turn } : null;
}

export const REALISTIC_TYPES: readonly string[] = Object.keys(FILES);
