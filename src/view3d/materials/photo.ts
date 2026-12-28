import { invalidate } from '@react-three/fiber';
import { RepeatWrapping, SRGBColorSpace, Texture, TextureLoader } from 'three';

/** Photographic PBR materials shipped in public/textures/<id>/{color,normal,roughness}.jpg. */
export type PhotoId = 'slate' | 'terrazzo-rose' | 'terrazzo-dark' | 'bark' | 'metal-gold' | 'steel-brushed' | 'stone-bricks' | 'tiles-white' | 'ash-floor' | 'oak-veneer';

export interface PhotoInfo {
  /** Real-world size one image covers (m), so it tiles at its true scale. */
  readonly width: number;
  readonly height: number;
  readonly roughness: number;
}

export const PHOTOS: Record<PhotoId, PhotoInfo> = {
  slate: { width: 2.4, height: 2.4, roughness: 1 },
  'terrazzo-rose': { width: 1, height: 1, roughness: 1 },
  'terrazzo-dark': { width: 1, height: 1, roughness: 1 },
  bark: { width: 0.5, height: 1, roughness: 1 },
  'metal-gold': { width: 1, height: 1, roughness: 1 },
  'steel-brushed': { width: 1, height: 1, roughness: 1 },
  'stone-bricks': { width: 1, height: 1, roughness: 1 },
  'tiles-white': { width: 1.2, height: 1.2, roughness: 1 },
  'ash-floor': { width: 1.2, height: 1.2, roughness: 1 },
  'oak-veneer': { width: 1, height: 1, roughness: 1 },
};

export const isPhotoId = (v: string): v is PhotoId => v in PHOTOS;

export interface PhotoMaps {
  map: Texture;
  normalMap: Texture;
  roughnessMap: Texture;
}

const cache = new Map<PhotoId, PhotoMaps>();

/** The maps of a photographic material, loaded once; the scene redraws as each one arrives. */
export function photoMaps(id: PhotoId): PhotoMaps | null {
  if (typeof document === 'undefined') return null;
  const cached = cache.get(id);
  if (cached) return cached;
  const info = PHOTOS[id];
  const loader = new TextureLoader();
  const load = (file: string, color: boolean) => {
    const t = loader.load(`${import.meta.env.BASE_URL}textures/${id}/${file}.jpg`, () => invalidate());
    t.wrapS = t.wrapT = RepeatWrapping;
    t.repeat.set(1 / info.width, 1 / info.height);
    t.anisotropy = 8;
    if (color) t.colorSpace = SRGBColorSpace;
    return t;
  };
  const maps = { map: load('color', true), normalMap: load('normal', false), roughnessMap: load('roughness', false) };
  cache.set(id, maps);
  return maps;
}
