/** Materials the user can give any wall, opening or object, optionally tinted with a colour. */
export type MaterialId =
  | 'paint'
  | 'plaster'
  | 'concrete'
  | 'brick'
  | 'stone'
  | 'marble'
  | 'terrazzo'
  | 'terrazzo-rose'
  | 'terrazzo-dark'
  | 'slate'
  | 'bark'
  | 'house-stucco'
  | 'metal-gold'
  | 'steel-brushed'
  | 'stone-bricks'
  | 'tiles-white'
  | 'ash-floor'
  | 'oak-veneer'
  | 'zellige'
  | 'terracotta'
  | 'oak'
  | 'walnut'
  | 'glass'
  | 'frosted-glass'
  | 'mirror'
  | 'steel'
  | 'black-metal'
  | 'aluminium'
  | 'brass'
  | 'fabric'
  | 'leather';

export interface Surface {
  readonly material: MaterialId;
  /** Tint as #rrggbb; null keeps the material's natural colour. */
  readonly color: string | null;
}

export interface MaterialInfo {
  readonly id: MaterialId;
  readonly label: string;
  readonly group: string;
  /** Natural colour, shown in the picker when no tint is set. */
  readonly base: string;
}

export const MATERIALS: readonly MaterialInfo[] = [
  { id: 'paint', label: 'Paint', group: 'Paint & masonry', base: '#f3efe8' },
  { id: 'plaster', label: 'Plaster', group: 'Paint & masonry', base: '#e9e2d6' },
  { id: 'concrete', label: 'Concrete', group: 'Paint & masonry', base: '#c9c6c0' },
  { id: 'brick', label: 'Brick', group: 'Paint & masonry', base: '#b5654a' },
  { id: 'stone', label: 'Stone', group: 'Stone & tiles', base: '#d9cbb6' },
  { id: 'marble', label: 'Marble', group: 'Stone & tiles', base: '#f3f1ec' },
  { id: 'terrazzo', label: 'Terrazzo', group: 'Stone & tiles', base: '#eee7dc' },
  { id: 'terrazzo-rose', label: 'Terrazzo, rose chips', group: 'Stone & tiles', base: '#e6d3cb' },
  { id: 'terrazzo-dark', label: 'Terrazzo, dark large chips', group: 'Stone & tiles', base: '#3a3a3c' },
  { id: 'slate', label: 'Black slate tiles', group: 'Stone & tiles', base: '#3b3d40' },
  { id: 'bark', label: 'Poplar bark', group: 'Wood', base: '#6f665a' },
  { id: 'house-stucco', label: 'House stucco (terracotta, real building)', group: 'Paint & masonry', base: '#d16755' },
  { id: 'ash-floor', label: 'Ash wood planks (photo)', group: 'Wood', base: '#c9b08f' },
  { id: 'oak-veneer', label: 'Oak veneer (photo)', group: 'Wood', base: '#b98c5a' },
  { id: 'tiles-white', label: 'White ceramic tiles (photo)', group: 'Stone & tiles', base: '#e9e9e7' },
  { id: 'stone-bricks', label: 'Split-face stone bricks (photo)', group: 'Stone & tiles', base: '#8d8579' },
  { id: 'steel-brushed', label: 'Brushed steel (photo)', group: 'Metal', base: '#a9aaab' },
  { id: 'metal-gold', label: 'Gold paint metal (photo)', group: 'Metal', base: '#b8923a' },
  { id: 'zellige', label: 'Zellige tiles', group: 'Stone & tiles', base: '#a32a33' },
  { id: 'terracotta', label: 'Terracotta', group: 'Stone & tiles', base: '#c2673f' },
  { id: 'oak', label: 'Oak', group: 'Wood', base: '#d6ab7c' },
  { id: 'walnut', label: 'Walnut', group: 'Wood', base: '#6e4a32' },
  { id: 'glass', label: 'Clear glass', group: 'Glass', base: '#dcecef' },
  { id: 'frosted-glass', label: 'Frosted glass', group: 'Glass', base: '#eef3f4' },
  { id: 'mirror', label: 'Mirror', group: 'Glass', base: '#e8eef0' },
  { id: 'steel', label: 'Brushed steel', group: 'Metal', base: '#c9cdd0' },
  { id: 'black-metal', label: 'Black metal', group: 'Metal', base: '#26292c' },
  { id: 'aluminium', label: 'Aluminium', group: 'Metal', base: '#b9bec2' },
  { id: 'brass', label: 'Brass', group: 'Metal', base: '#c9a45c' },
  { id: 'fabric', label: 'Fabric', group: 'Soft', base: '#c9b6a0' },
  { id: 'leather', label: 'Leather', group: 'Soft', base: '#8a4f33' },
];

const BY_ID = new Map(MATERIALS.map((m) => [m.id, m]));
const HEX_COLOR = /^#[0-9a-f]{6}$/i;

export const isMaterialId = (v: unknown): v is MaterialId => typeof v === 'string' && BY_ID.has(v as MaterialId);

export const materialInfo = (id: MaterialId): MaterialInfo => BY_ID.get(id)!;

/** See-through materials: rendered transparent and without shadows. */
export const isGlass = (id: MaterialId) => id === 'glass' || id === 'frosted-glass';

/** The colour a surface shows: its tint, else the material's natural colour. */
export const surfaceColor = (s: Surface) => s.color ?? materialInfo(s.material).base;

/** Validate untrusted data (plan files); anything malformed is dropped. */
export function parseSurface(raw: unknown): Surface | undefined {
  if (typeof raw !== 'object' || raw === null) return undefined;
  const { material, color } = raw as Record<string, unknown>;
  if (!isMaterialId(material)) return undefined;
  return { material, color: typeof color === 'string' && HEX_COLOR.test(color) ? color : null };
}
