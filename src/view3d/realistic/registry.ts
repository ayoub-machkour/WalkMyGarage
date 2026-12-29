/**
 * Realistic models (CC0 from Poly Haven, CC Attribution from Sketchfab; see the CREDITS files
 * in public/models), keyed by catalog type. Files are produced by `npm run models` and
 * `npm run models:sketchfab`, and served from this app's own origin.
 * Types without an entry keep their procedural model.
 */
export type QuarterTurns = 0 | 1 | 2 | 3;

interface ModelFile {
  file: string;
  /**
   * Quarter turns (counter-clockwise seen from above) that bring the source model's front
   * to +z like the plan's: 2 for a model facing -z, 3 for one facing +x.
   */
  quarterTurns?: QuarterTurns;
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
  'olive-tree': { file: 'olive-tree' },
  'palm-planter': { file: 'palm-planter' },
  'pendant-lamp': { file: 'pendant-lamp' },
  cctv: { file: 'cctv' },
  'security-camera': { file: 'security-camera' },
  'glass-cabinet': { file: 'glass-cabinet' },
  sideboard: { file: 'sideboard' },
  // Sketchfab, CC Attribution (credits in public/models/CREDITS-SKETCHFAB.md).
  'kitchen-sink-counter': { file: 'kitchen-sink-counter' },
  'sink-compact': { file: 'sink-compact' },
  'modern-sofa': { file: 'modern-sofa' },
  toilet: { file: 'toilet' },
  tv: { file: 'tv' },
  'espresso-machine': { file: 'espresso-machine' },
  'pastry-vitrine': { file: 'pastry-vitrine', quarterTurns: 3 },
  washbasin: { file: 'washbasin', quarterTurns: 3 },
  urinal: { file: 'urinal' },
  fridge: { file: 'fridge' },
  'drinks-fridge': { file: 'drinks-fridge', quarterTurns: 3 },
  'neon-sign': { file: 'neon-sign' },
  blender: { file: 'blender' },
  'guest-blue': { file: 'guest-blue' },
  'guest-talking': { file: 'guest-talking' },
  'guest-man': { file: 'guest-man' },
  'cash-register': { file: 'cash-register' },
  'person-waiter': { file: 'person-waiter' },
  'person-barista': { file: 'person-barista' },
  'person-dishwasher': { file: 'person-dishwasher' },
};

export interface RealisticModelRef {
  url: string;
  quarterTurns: QuarterTurns;
}

export function realisticModel(type: string): RealisticModelRef | null {
  // Own keys only: an item type from a file must not reach Object.prototype members.
  const entry = Object.hasOwn(FILES, type) ? FILES[type] : undefined;
  return entry ? { url: `${import.meta.env.BASE_URL}models/${entry.file}.glb`, quarterTurns: entry.quarterTurns ?? 0 } : null;
}

export const REALISTIC_TYPES: readonly string[] = Object.keys(FILES);
