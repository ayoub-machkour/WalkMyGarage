import { useFacadeTextures } from '../facadeTextures';
import { createContext, useContext } from 'react';
import { DoubleSide, FrontSide, MeshPhysicalMaterial, MeshStandardMaterial } from 'three';
import type { Surface } from '../../model/materials';
import { palette } from '../../ui/theme';
import { useCut } from '../cutaway';
import { surfaceLook, type Look } from './surfaceLook';

const HIGHLIGHT_INTENSITY = 0.35;

/** Glass and lacquered surfaces need the heavier physical shader; the rest use the standard one. */
const needsPhysical = (look: Look) => look.opacity < 1 || look.clearcoat > 0;

/** Material for a mesh, from a user-chosen surface; glows in the accent colour when highlighted. */
export function SurfaceMaterial({ surface, highlight = false }: { surface: Surface; highlight?: boolean }) {
  // Re-render when the facade photographs arrive: the house stucco is one of them.
  useFacadeTextures();
  const look = surfaceLook(surface);
  const seeThrough = look.opacity < 1;
  const cut = useCut();
  const props = {
    // A new material per kind: three.js only rebuilds its shader when a texture or transparency is first added.
    key: `${surface.material}-${cut.length}-${look.map ? 'map' : 'flat'}`,
    color: look.color,
    map: look.map,
    normalMap: look.normalMap ?? null,
    roughnessMap: look.roughnessMap ?? null,
    roughness: look.roughness,
    metalness: look.metalness,
    transparent: seeThrough,
    opacity: look.opacity,
    depthWrite: !seeThrough,
    // A cut wall is hollow: showing its inner faces reads as a solid section.
    side: seeThrough || cut.length > 0 ? DoubleSide : FrontSide,
    clippingPlanes: cut,
    clipShadows: true,
    emissive: highlight ? palette.accent : '#000000',
    emissiveIntensity: highlight ? HIGHLIGHT_INTENSITY : 0,
  };
  const { key, ...rest } = props;
  return needsPhysical(look) ? (
    <meshPhysicalMaterial key={key} {...rest} clearcoat={look.clearcoat} clearcoatRoughness={0.1} />
  ) : (
    <meshStandardMaterial key={key} {...rest} />
  );
}

/** Same look as a plain three.js material, for meshes that are not declared in JSX (loaded models). */
export function lookMaterial(look: Look): MeshStandardMaterial {
  const seeThrough = look.opacity < 1;
  const params = {
    color: look.color,
    map: look.map,
    normalMap: look.normalMap ?? null,
    roughnessMap: look.roughnessMap ?? null,
    roughness: look.roughness,
    metalness: look.metalness,
    transparent: seeThrough,
    opacity: look.opacity,
    depthWrite: !seeThrough,
    side: seeThrough ? DoubleSide : FrontSide,
  };
  return needsPhysical(look)
    ? new MeshPhysicalMaterial({ ...params, clearcoat: look.clearcoat, clearcoatRoughness: 0.1 })
    : new MeshStandardMaterial(params);
}

/** When set, every part of a furniture model uses this surface instead of its own materials. */
export const SurfaceOverride = createContext<Surface | null>(null);

export const useSurfaceOverride = () => useContext(SurfaceOverride);
