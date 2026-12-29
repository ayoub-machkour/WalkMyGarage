/** Furniture and structure that can be placed on a plan. Sizes in metres. */
export type Category = 'structure' | 'seating' | 'tables' | 'service' | 'kitchen' | 'bathroom' | 'tech' | 'living' | 'decor' | 'people' | 'lighting';

export interface CatalogEntry {
  readonly type: string;
  readonly name: string;
  readonly category: Category;
  readonly width: number;
  readonly depth: number;
  readonly height: number;
  /** Default mounting height of the bottom edge. */
  readonly elevation?: number;
  /** Round footprint (tables, plants): drawn and collided as a circle. */
  readonly round?: boolean;
  /** Placed locked (cannot be dragged until unlocked). */
  readonly locked?: boolean;
  /** Blocks walking in walkthrough mode (default true unless mounted high). */
  readonly solid?: boolean;
  readonly keywords?: string;
}

export const CATEGORIES: { id: Category; label: string }[] = [
  { id: 'structure', label: 'Structure' },
  { id: 'seating', label: 'Seating' },
  { id: 'tables', label: 'Tables' },
  { id: 'service', label: 'Service' },
  { id: 'kitchen', label: 'Kitchen' },
  { id: 'bathroom', label: 'Bathroom' },
  { id: 'tech', label: 'Tech' },
  { id: 'living', label: 'Living' },
  { id: 'decor', label: 'Decor' },
  { id: 'people', label: 'People' },
  { id: 'lighting', label: 'Lighting' },
];

export const CATALOG: readonly CatalogEntry[] = [
  { type: 'column', name: 'Column', category: 'structure', width: 0.25, depth: 0.25, height: 3.0, keywords: 'pillar pier poteau' },
  { type: 'round-column', name: 'Round column', category: 'structure', width: 0.3, depth: 0.3, height: 3.0, round: true, keywords: 'pillar' },
  { type: 'block', name: 'Custom block', category: 'structure', width: 1.0, depth: 0.6, height: 1.1, keywords: 'extrude boss base box solid counter comptoir podium' },
  { type: 'stairs', name: 'Stairs', category: 'structure', width: 1.0, depth: 2.8, height: 3.0, keywords: 'staircase escalier steps' },
  { type: 'chair', name: 'Chair', category: 'seating', width: 0.45, depth: 0.55, height: 0.95, keywords: 'chaise' },
  { type: 'bistro-chair', name: 'Bistro chair', category: 'seating', width: 0.5, depth: 0.52, height: 0.9, keywords: 'cafe terrace' },
  { type: 'stool', name: 'Bar stool', category: 'seating', width: 0.45, depth: 0.45, height: 0.75, round: true, keywords: 'tabouret' },
  { type: 'bench', name: 'Banquette', category: 'seating', width: 1.6, depth: 0.55, height: 0.9, keywords: 'bench sofa seat' },
  { type: 'armchair', name: 'Armchair', category: 'seating', width: 0.85, depth: 0.77, height: 1.05, keywords: 'fauteuil' },
  { type: 'sofa', name: 'Sofa', category: 'living', width: 1.8, depth: 0.82, height: 0.72, keywords: 'couch canape' },
  { type: 'table-square', name: 'Square table', category: 'tables', width: 0.7, depth: 0.7, height: 0.75, keywords: 'cafe' },
  { type: 'table-round', name: 'Round table', category: 'tables', width: 0.7, depth: 0.7, height: 0.75, round: true, keywords: 'bistro cafe' },
  { type: 'table-long', name: 'Long table', category: 'tables', width: 1.6, depth: 0.8, height: 0.75, keywords: 'dining' },
  { type: 'cafe-counter', name: 'Café counter', category: 'service', width: 3.0, depth: 0.8, height: 1.1, keywords: 'comptoir bar zinc service fluted' },
  { type: 'counter', name: 'Plain counter', category: 'service', width: 2.4, depth: 0.7, height: 1.1, keywords: 'bar comptoir worktop' },
  { type: 'back-bar', name: 'Back bar', category: 'service', width: 2.4, depth: 0.45, height: 2.3, keywords: 'shelves bottles cups etagere arriere bar' },
  { type: 'pastry-vitrine', name: 'Pastry vitrine', category: 'service', width: 1.2, depth: 0.8, height: 1.35, keywords: 'display showcase cakes patisserie vitrine refrigeree' },
  { type: 'display-vitrine', name: 'Glass display case', category: 'service', width: 0.9, depth: 0.45, height: 1.9, keywords: 'vitrine showcase cabinet glass' },
  { type: 'glass-cabinet', name: 'Glass-front cabinet', category: 'service', width: 2.0, depth: 0.67, height: 2.24, keywords: 'vitrine vaisselier buffet display showcase glass doors' },
  { type: 'cash-register', name: 'Cash register (POS)', category: 'service', width: 0.38, depth: 0.42, height: 0.42, elevation: 1.1, solid: false, keywords: 'pos point of sale caisse tpv till checkout terminal' },
  { type: 'base-cabinet', name: 'Base cabinet (shelves and doors)', category: 'kitchen', width: 0.9, depth: 0.58, height: 0.85, keywords: 'cabinet shelves under counter countertop base unit meuble bas placard etagere rangement' },
  { type: 'sideboard', name: 'Fluted sideboard', category: 'service', width: 2.4, depth: 0.52, height: 0.68, keywords: 'buffet credenza cabinet meuble low' },
  { type: 'coffee-grinder', name: 'Coffee grinder (Mazzer)', category: 'service', width: 0.23, depth: 0.3, height: 0.62, elevation: 1.1, solid: false, keywords: 'moulin cafe mazzer major grinder espresso doser' },
  { type: 'blender', name: 'Blender (wall machine)', category: 'service', width: 0.28, depth: 0.21, height: 0.45, elevation: 1.1, solid: false, keywords: 'mixeur smoothie wall breaker blender juice jus' },
  { type: 'teapot', name: 'Moroccan teapot', category: 'service', width: 0.27, depth: 0.16, height: 0.25, elevation: 1.1, solid: false, keywords: 'theiere the menthe mint tea barrad silver maroc' },
  { type: 'sofa-u', name: 'U-shaped sofa', category: 'living', width: 3.2, depth: 2.0, height: 0.82, keywords: 'canape angle sectional corner u shape lounge' },
  { type: 'drinks-fridge', name: 'Drinks fridge', category: 'service', width: 1.1, depth: 0.65, height: 2.0, keywords: 'glass door frigo boissons soda' },
  { type: 'espresso-machine', name: 'Espresso machine', category: 'service', width: 0.8, depth: 0.55, height: 0.5, elevation: 1.1, solid: false, keywords: 'coffee cafe' },
  { type: 'pos', name: 'POS terminal', category: 'service', width: 0.38, depth: 0.3, height: 0.4, elevation: 1.1, solid: false, keywords: 'cash register computer caisse' },
  { type: 'tea-station', name: 'Tea station', category: 'service', width: 0.6, depth: 0.45, height: 0.45, elevation: 1.1, solid: false, keywords: 'the samovar' },
  { type: 'glass-washer', name: 'Glass washer', category: 'kitchen', width: 0.6, depth: 0.6, height: 0.85, keywords: 'dishwasher plonge' },
  { type: 'water-softener', name: 'Water softener', category: 'kitchen', width: 0.3, depth: 0.3, height: 0.6, round: true, keywords: 'adoucisseur' },
  { type: 'sink', name: 'Sink unit', category: 'kitchen', width: 1.2, depth: 0.6, height: 0.9, keywords: 'evier plonge' },
  { type: 'fridge', name: 'Fridge', category: 'kitchen', width: 0.7, depth: 0.7, height: 1.9, keywords: 'refrigerator frigo' },
  { type: 'toilet', name: 'Toilet', category: 'bathroom', width: 0.38, depth: 0.68, height: 0.8, keywords: 'wc toilette cuvette lavatory' },
  { type: 'washbasin', name: 'Washbasin', category: 'bathroom', width: 0.55, depth: 0.45, height: 0.88, keywords: 'lavabo basin sink hand wash vasque' },
  { type: 'urinal', name: 'Urinal', category: 'bathroom', width: 0.36, depth: 0.34, height: 0.62, elevation: 0.5, keywords: 'urinoir wc' },
  { type: 'mirror', name: 'Mirror', category: 'bathroom', width: 0.5, depth: 0.03, height: 0.75, elevation: 1.15, keywords: 'miroir glass wall' },
  { type: 'hand-dryer', name: 'Hand dryer', category: 'bathroom', width: 0.28, depth: 0.2, height: 0.3, elevation: 1.1, keywords: 'seche mains dryer' },
  { type: 'shelf', name: 'Shelving', category: 'kitchen', width: 1.0, depth: 0.4, height: 1.8, keywords: 'rack etagere storage' },
  { type: 'tv', name: 'Wall TV', category: 'tech', width: 1.25, depth: 0.08, height: 0.72, elevation: 2.0, solid: false, keywords: 'television football screen' },
  { type: 'tv-stand', name: 'TV on stand', category: 'tech', width: 1.25, depth: 0.6, height: 1.95, solid: false, keywords: 'television football screen outdoor patio terrace pole' },
  { type: 'ac-unit', name: 'AC unit', category: 'tech', width: 0.9, depth: 0.25, height: 0.3, elevation: 2.5, solid: false, keywords: 'air conditioning clim climatiseur' },
  { type: 'pendant-lamp', name: 'Chandelier', category: 'decor', width: 0.4, depth: 0.35, height: 1.3, elevation: 2.45, round: true, solid: false, keywords: 'light lustre suspension luminaire pendant lamp chandelier' },
  { type: 'neon-sign', name: 'Neon sign (coffee)', category: 'decor', width: 1.6, depth: 0.04, height: 0.6, elevation: 2.9, solid: false, keywords: 'enseigne lettres lumineuses channel letter sign storefront facade coffee cafe' },
  { type: 'menu-board', name: 'Menu board', category: 'decor', width: 1.2, depth: 0.04, height: 0.8, elevation: 1.9, solid: false, keywords: 'carte tableau sign' },
  { type: 'security-camera', name: 'Security camera (wall)', category: 'tech', width: 0.3, depth: 0.3, height: 0.25, elevation: 2.6, solid: false, keywords: 'camera security surveillance cctv camera de surveillance' },
  { type: 'cctv', name: 'CCTV camera', category: 'tech', width: 0.17, depth: 0.55, height: 0.29, elevation: 2.6, solid: false, keywords: 'camera security surveillance' },
  { type: 'bed', name: 'Bed', category: 'living', width: 1.6, depth: 2.05, height: 0.9, keywords: 'lit' },
  { type: 'plant', name: 'Plant', category: 'decor', width: 0.5, depth: 0.5, height: 1.2, round: true, keywords: 'pot plante' },
  { type: 'topiary', name: 'Round topiary tree (arborvitae)', category: 'decor', width: 0.7, depth: 0.7, height: 1.5, round: true, keywords: 'topiary arborvitae thuja boule arbre rond buis plante pot outdoor' },
  { type: 'palm-planter', name: 'Palm tree in planter', category: 'decor', width: 1.2, depth: 1.2, height: 2.4, round: true, keywords: 'palm palmier planter pot bac arbre tropical outdoor' },
  { type: 'olive-tree', name: 'Olive tree (outdoor)', category: 'decor', width: 3.0, depth: 3.0, height: 4.0, round: true, keywords: 'olive olivier tree arbre outdoor garden jardin terrasse' },
  { type: 'tree', name: 'Tree', category: 'decor', width: 1.6, depth: 1.6, height: 4.0, round: true, keywords: 'arbre outdoor' },
  { type: 'kitchen-sink-counter', name: 'Kitchen corner counter with sink', category: 'kitchen', width: 2.35, depth: 2.18, height: 1.25, keywords: 'blue marble counter sink evier comptoir cuisine angle' },
  { type: 'sink-compact', name: 'Sink (compact)', category: 'kitchen', width: 0.8, depth: 0.43, height: 0.55, elevation: 0.9, keywords: 'sink basin vasque evier lavabo' },
  { type: 'modern-sofa', name: 'Modern sofa', category: 'living', width: 2.0, depth: 0.78, height: 0.6, keywords: 'sofa canape salon couch' },
  { type: 'platform', name: 'Base / podium', category: 'structure', width: 3.0, depth: 2.0, height: 0.15, solid: false, keywords: 'base podium dais deck estrade plateforme socle raised floor' },
  { type: 'person-seated', name: 'Guest, seated', category: 'people', width: 0.5, depth: 0.62, height: 1.25, solid: false, keywords: 'client customer human person sitting assis personne' },
  { type: 'guest-blue', name: 'Guest, blue shirt', category: 'people', width: 0.8, depth: 0.78, height: 1.29, solid: false, keywords: 'client customer man homme sitting assis' },
  { type: 'guest-talking', name: 'Guest, talking', category: 'people', width: 0.64, depth: 0.83, height: 1.3, solid: false, keywords: 'client customer man homme sitting assis' },
  { type: 'guest-man', name: 'Guest, man', category: 'people', width: 0.61, depth: 0.83, height: 1.3, solid: false, keywords: 'client customer man homme sitting assis' },
  { type: 'person-waiter', name: 'Waiter with tray', category: 'people', width: 0.71, depth: 0.48, height: 1.78, solid: false, keywords: 'serveur server staff human person personne' },
  { type: 'person-barista', name: 'Barista', category: 'people', width: 0.64, depth: 0.52, height: 1.78, solid: false, keywords: 'counter comptoir staff human person personne coffee' },
  { type: 'person-dishwasher', name: 'Kitchen hand washing dishes', category: 'people', width: 0.52, depth: 0.63, height: 1.78, solid: false, keywords: 'plonge cuisine vaisselle staff human person personne' },
  { type: 'downlight', name: 'Recessed spot', category: 'lighting', width: 0.15, depth: 0.15, height: 0.03, elevation: 3.72, round: true, solid: false, keywords: 'spot led light eclairage encastre ceiling plafond' },
  { type: 'wall-sconce', name: 'Wall light', category: 'lighting', width: 0.16, depth: 0.1, height: 0.3, elevation: 2.0, solid: false, keywords: 'applique light eclairage mur wall' },
  { type: 'coffered-ceiling', name: 'Coffered illuminated ceiling', category: 'lighting', width: 4.0, depth: 4.0, height: 0.25, elevation: 3.75, solid: false, keywords: 'plafond caisson led ceiling roof coffer light' },
  { type: 'rug', name: 'Rug', category: 'decor', width: 2.0, depth: 1.4, height: 0.01, solid: false, keywords: 'tapis carpet' },
];

const BY_TYPE = new Map(CATALOG.map((e) => [e.type, e]));

export function catalogEntry(type: string): CatalogEntry | undefined {
  return BY_TYPE.get(type);
}

export function searchCatalog(query: string, category: Category | 'all' = 'all'): CatalogEntry[] {
  const q = query.trim().toLowerCase();
  return CATALOG.filter(
    (e) =>
      (category === 'all' || e.category === category) &&
      (!q || `${e.name} ${e.type} ${e.keywords ?? ''}`.toLowerCase().includes(q)),
  );
}

/** Whether an item stops people walking (used for collisions and walkway checks). */
export function isSolid(type: string): boolean {
  return catalogEntry(type)?.solid ?? true;
}
