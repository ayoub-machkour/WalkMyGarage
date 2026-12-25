import type { ReactNode } from 'react';

export type V3 = [number, number, number];

export interface MaterialProps {
  color: string;
  roughness?: number;
  metalness?: number;
  emissive?: string;
}

export const MAT = {
  wood: { color: '#b07a4e', roughness: 0.55 },
  lightWood: { color: '#d2a878', roughness: 0.6 },
  fabric: { color: '#c9b6a0', roughness: 0.95 },
  leather: { color: '#9a5b3c', roughness: 0.7 },
  plaster: { color: '#f1ebe2', roughness: 0.9 },
  steel: { color: '#c3c7ca', roughness: 0.35, metalness: 0.6 },
  darkSteel: { color: '#5d6266', roughness: 0.4, metalness: 0.5 },
  screen: { color: '#26292c', roughness: 0.25, metalness: 0.2 },
  white: { color: '#f6f6f3', roughness: 0.5 },
  terracotta: { color: '#c2673f', roughness: 0.85 },
  leaf: { color: '#7f9a5a', roughness: 0.9 },
  trunk: { color: '#7a5a3e', roughness: 0.9 },
  stone: { color: '#ddd3c4', roughness: 0.7 },
  linen: { color: '#ece6dc', roughness: 0.95 },
} satisfies Record<string, MaterialProps>;

export function Mat({ m, highlight }: { m: MaterialProps; highlight?: boolean }) {
  return <meshStandardMaterial {...m} emissive={highlight ? '#c2673f' : '#000000'} emissiveIntensity={highlight ? 0.35 : 0} />;
}

/** Box from its centre position and size. */
export function Box({ p, s, m, hl }: { p: V3; s: V3; m: MaterialProps; hl?: boolean }) {
  return (
    <mesh position={p} castShadow receiveShadow>
      <boxGeometry args={s} />
      <Mat m={m} highlight={hl} />
    </mesh>
  );
}

/** Vertical cylinder from its centre position. */
export function Cyl({ p, r, h, m, hl, r2, seg = 24 }: { p: V3; r: number; h: number; m: MaterialProps; hl?: boolean; r2?: number; seg?: number }) {
  return (
    <mesh position={p} castShadow receiveShadow>
      <cylinderGeometry args={[r, r2 ?? r, h, seg]} />
      <Mat m={m} highlight={hl} />
    </mesh>
  );
}

export function Sphere({ p, r, m, hl, scale }: { p: V3; r: number; m: MaterialProps; hl?: boolean; scale?: V3 }) {
  return (
    <mesh position={p} scale={scale} castShadow receiveShadow>
      <sphereGeometry args={[r, 20, 14]} />
      <Mat m={m} highlight={hl} />
    </mesh>
  );
}

/** Four legs at the corners of a w × d footprint, inset by `inset`. */
export function Legs({ w, d, h, t, m, hl, inset = 0.04 }: { w: number; d: number; h: number; t: number; m: MaterialProps; hl?: boolean; inset?: number }): ReactNode {
  const x = w / 2 - inset - t / 2;
  const z = d / 2 - inset - t / 2;
  return [
    [-x, -z],
    [x, -z],
    [x, z],
    [-x, z],
  ].map(([lx, lz]) => <Box key={`${lx},${lz}`} p={[lx!, h / 2, lz!]} s={[t, h, t]} m={m} hl={hl} />);
}
