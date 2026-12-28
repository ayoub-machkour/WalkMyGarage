import type { Texture } from 'three';
import { isGlass, materialInfo, type MaterialId, type Surface } from '../../model/materials';
import { houseStuccoTexture } from '../facadeTextures';
import { photoMaps, type PhotoId } from './photo';
import { finishTexture, surfaceTexture } from './textures';

/** Everything a renderer needs to draw a surface. */
export interface Look {
  color: string;
  roughness: number;
  metalness: number;
  map: Texture | null;
  normalMap?: Texture | null;
  roughnessMap?: Texture | null;
  /** 1 is opaque; glass is below 1 and drawn see-through. */
  opacity: number;
  /** Clear lacquer layer (glass, polished stone). */
  clearcoat: number;
}

interface Recipe {
  roughness: number;
  metalness?: number;
  opacity?: number;
  clearcoat?: number;
  texture?: () => Texture | null;
  /** A photographic material: colour, normal and roughness maps. */
  photo?: PhotoId;
}

const RECIPES: Record<MaterialId, Recipe> = {
  paint: { roughness: 0.9 },
  plaster: { roughness: 0.92, texture: () => finishTexture('plaster') },
  concrete: { roughness: 0.8, texture: () => finishTexture('concrete') },
  brick: { roughness: 0.9, texture: () => finishTexture('brick') },
  stone: { roughness: 0.6, texture: () => finishTexture('stone') },
  marble: { roughness: 0.15, clearcoat: 0.6, texture: () => surfaceTexture('marble') },
  terrazzo: { roughness: 0.35, clearcoat: 0.3, texture: () => finishTexture('terrazzo') },
  'terrazzo-rose': { roughness: 1, clearcoat: 0.15, photo: 'terrazzo-rose' },
  'terrazzo-dark': { roughness: 1, clearcoat: 0.15, photo: 'terrazzo-dark' },
  slate: { roughness: 1, photo: 'slate' },
  bark: { roughness: 1, photo: 'bark' },
  'house-stucco': { roughness: 0.95, texture: () => houseStuccoTexture() },
  'ash-floor': { roughness: 1, photo: 'ash-floor' },
  'oak-veneer': { roughness: 1, photo: 'oak-veneer' },
  'tiles-white': { roughness: 1, clearcoat: 0.2, photo: 'tiles-white' },
  'stone-bricks': { roughness: 1, photo: 'stone-bricks' },
  'steel-brushed': { roughness: 1, metalness: 0.6, photo: 'steel-brushed' },
  'metal-gold': { roughness: 1, metalness: 0.6, photo: 'metal-gold' },
  zellige: { roughness: 0.2, clearcoat: 0.5, texture: () => finishTexture('zellige') },
  terracotta: { roughness: 0.8, texture: () => finishTexture('terracotta') },
  oak: { roughness: 0.55, texture: () => finishTexture('oak') },
  walnut: { roughness: 0.5, texture: () => surfaceTexture('walnut') },
  glass: { roughness: 0.03, opacity: 0.18, clearcoat: 1 },
  'frosted-glass': { roughness: 0.45, opacity: 0.55, clearcoat: 0.3 },
  mirror: { roughness: 0.1, metalness: 0.7 },
  steel: { roughness: 0.28, metalness: 0.85 },
  'black-metal': { roughness: 0.4, metalness: 0.6 },
  aluminium: { roughness: 0.35, metalness: 0.75 },
  brass: { roughness: 0.28, metalness: 0.9 },
  fabric: { roughness: 0.95, texture: () => surfaceTexture('fabric') },
  leather: { roughness: 0.6 },
};

/**
 * How a surface looks. A textured material keeps its own colours unless tinted;
 * a plain one shows its tint or its natural colour.
 */
export function surfaceLook(surface: Surface): Look {
  const recipe = RECIPES[surface.material];
  const photo = recipe.photo ? photoMaps(recipe.photo) : null;
  const map = photo?.map ?? recipe.texture?.() ?? null;
  const natural = materialInfo(surface.material).base;
  return {
    color: surface.color ?? (map ? '#ffffff' : natural),
    roughness: recipe.roughness,
    metalness: recipe.metalness ?? 0,
    map,
    normalMap: photo?.normalMap ?? null,
    roughnessMap: photo?.roughnessMap ?? null,
    opacity: isGlass(surface.material) ? (recipe.opacity ?? 0.2) : 1,
    clearcoat: recipe.clearcoat ?? 0,
  };
}
