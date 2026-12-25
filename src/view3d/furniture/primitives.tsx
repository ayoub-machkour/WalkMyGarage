import { RoundedBox } from '@react-three/drei';
import type { ReactNode } from 'react';
import { SurfaceMaterial, useSurfaceOverride } from '../materials/SurfaceMaterial';
import { surfaceTexture, type SurfaceKind } from '../materials/textures';

export type V3 = [number, number, number];

export interface MaterialProps {
  color: string;
  roughness?: number;
  metalness?: number;
  /** Self-lit colour (LED strips, screens, lit fridges). */
  emissive?: string;
  emissiveIntensity?: number;
  /** See-through surfaces (glass). */
  opacity?: number;
  /** Procedural surface pattern multiplied with `color`. */
  tex?: SurfaceKind;
}

export const MAT = {
  wood: { color: '#b07a4e', roughness: 0.55 },
  lightWood: { color: '#d2a878', roughness: 0.6 },
  walnut: { color: '#ffffff', roughness: 0.5, tex: 'walnut' },
  oak: { color: '#e9c9a0', roughness: 0.55, tex: 'walnut' },
  marble: { color: '#ffffff', roughness: 0.18, tex: 'marble' },
  fabric: { color: '#c9b6a0', roughness: 0.95, tex: 'fabric' },
  velvet: { color: '#2f5d50', roughness: 0.9, tex: 'fabric' },
  rattan: { color: '#c9a26b', roughness: 0.8, tex: 'fabric' },
  leather: { color: '#8a4f33', roughness: 0.62 },
  plaster: { color: '#f1ebe2', roughness: 0.9 },
  steel: { color: '#d4d8db', roughness: 0.22, metalness: 0.85 },
  darkSteel: { color: '#3c4044', roughness: 0.4, metalness: 0.6 },
  black: { color: '#1d1f21', roughness: 0.45, metalness: 0.3 },
  brass: { color: '#c9a45c', roughness: 0.28, metalness: 0.9 },
  screen: { color: '#1b1e21', roughness: 0.2, metalness: 0.2 },
  white: { color: '#f6f6f3', roughness: 0.45 },
  ceramic: { color: '#fbfaf7', roughness: 0.2 },
  terracotta: { color: '#c2673f', roughness: 0.85 },
  leaf: { color: '#5f8a4a', roughness: 0.85 },
  leafLight: { color: '#86ad62', roughness: 0.85 },
  trunk: { color: '#7a5a3e', roughness: 0.9 },
  stone: { color: '#ddd3c4', roughness: 0.7 },
  linen: { color: '#ece6dc', roughness: 0.95 },
  // Real mirrors would reflect the room; a light silver reads as a mirror without that cost.
  mirror: { color: '#c3cdd2', roughness: 0.1, metalness: 0.7 },
  chrome: { color: '#e8ecef', roughness: 0.12, metalness: 1 },
  glass: { color: '#dcecef', roughness: 0.04, metalness: 0.1, opacity: 0.22 },
  led: { color: '#fff4dc', emissive: '#ffe7b8', emissiveIntensity: 1.6 },
  greenPaint: { color: '#2f4f46', roughness: 0.7 },
} satisfies Record<string, MaterialProps>;

const HIGHLIGHT = '#c2673f';

/** A model part's own material, or the item's chosen surface when one is set. */
export function Mat({ m, highlight }: { m: MaterialProps; highlight?: boolean }) {
  const override = useSurfaceOverride();
  if (override) return <SurfaceMaterial surface={override} highlight={highlight} />;
  const map = m.tex ? surfaceTexture(m.tex) : null;
  const transparent = m.opacity !== undefined && m.opacity < 1;
  return (
    <meshStandardMaterial
      color={m.color}
      roughness={m.roughness ?? 0.6}
      metalness={m.metalness ?? 0}
      map={map}
      transparent={transparent}
      opacity={m.opacity ?? 1}
      depthWrite={!transparent}
      emissive={highlight ? HIGHLIGHT : (m.emissive ?? '#000000')}
      emissiveIntensity={highlight ? 0.35 : (m.emissiveIntensity ?? (m.emissive ? 1 : 0))}
    />
  );
}

interface Common {
  m: MaterialProps;
  hl?: boolean;
}

/** Box from its centre position and size. */
export function Box({ p, s, m, hl, r }: Common & { p: V3; s: V3; r?: V3 }) {
  const glass = m.opacity !== undefined && m.opacity < 1;
  return (
    <mesh position={p} rotation={r} castShadow={!glass} receiveShadow>
      <boxGeometry args={s} />
      <Mat m={m} highlight={hl} />
    </mesh>
  );
}

/** Box with softly rounded edges (cushions, polished bodies). */
export function RBox({ p, s, m, hl, radius = 0.03 }: Common & { p: V3; s: V3; radius?: number }) {
  const safe = Math.max(0.001, Math.min(radius, ...s.map((v) => v / 2 - 0.001)));
  return (
    <RoundedBox position={p} args={s} radius={safe} smoothness={3} castShadow receiveShadow>
      <Mat m={m} highlight={hl} />
    </RoundedBox>
  );
}

/** Vertical cylinder from its centre position. */
export function Cyl({ p, r, h, m, hl, r2, seg = 24, rot }: Common & { p: V3; r: number; h: number; r2?: number; seg?: number; rot?: V3 }) {
  return (
    <mesh position={p} rotation={rot} castShadow receiveShadow>
      <cylinderGeometry args={[r, r2 ?? r, h, seg]} />
      <Mat m={m} highlight={hl} />
    </mesh>
  );
}

/** Horizontal bar along x (rails, handles). */
export function BarX({ p, r, len, m, hl }: Common & { p: V3; r: number; len: number }) {
  return <Cyl p={p} r={r} h={len} m={m} hl={hl} seg={12} rot={[0, 0, Math.PI / 2]} />;
}

export function Sphere({ p, r, m, hl, scale }: Common & { p: V3; r: number; scale?: V3 }) {
  return (
    <mesh position={p} scale={scale} castShadow receiveShadow>
      <sphereGeometry args={[r, 20, 14]} />
      <Mat m={m} highlight={hl} />
    </mesh>
  );
}

/** Half ring standing upright in the x-y plane (bentwood chair backs). */
export function Arc({ p, radius, tube, m, hl }: Common & { p: V3; radius: number; tube: number }) {
  return (
    <mesh position={p} castShadow>
      <torusGeometry args={[radius, tube, 8, 24, Math.PI]} />
      <Mat m={m} highlight={hl} />
    </mesh>
  );
}

/** Four legs at the corners of a w × d footprint, inset by `inset`; tapered when `taper` < 1. */
export function Legs({ w, d, h, t, m, hl, inset = 0.04, taper = 1 }: Common & { w: number; d: number; h: number; t: number; inset?: number; taper?: number }): ReactNode {
  const x = w / 2 - inset - t / 2;
  const z = d / 2 - inset - t / 2;
  return [
    [-x, -z],
    [x, -z],
    [x, z],
    [-x, z],
  ].map(([lx, lz]) =>
    taper < 1 ? (
      <Cyl key={`${lx},${lz}`} p={[lx!, h / 2, lz!]} r={t / 2} r2={(t / 2) * taper} h={h} m={m} hl={hl} seg={10} />
    ) : (
      <Box key={`${lx},${lz}`} p={[lx!, h / 2, lz!]} s={[t, h, t]} m={m} hl={hl} />
    ),
  );
}
