import type { ReactNode } from 'react';
import { repeatCount } from '../../model/limits';
import { stepCount } from '../../model/stairs';
import type { Item } from '../../model/types';
import { CofferedCeiling, Downlight, WallSconce } from './lighting';
import { PersonModel } from './people';
import { Arc, BarX, Box, Cyl, Legs, Mat, MAT, RBox, Sphere, type MaterialProps } from './primitives';

type P = { hl: boolean };

/**
 * Bounded count for decorative repeats. Nested repeats (bottles on shelves) must stay
 * small so an oversized object from a file cannot multiply into a huge mesh count.
 */
const few = (n: number, max: number) => Math.min(max, repeatCount(n));
const MAX_ON_SHELF = 24;

/** Small bottles and cups in fixed patterns, so shelves look stocked without randomness. */
const BOTTLE_COLORS = ['#2f5d3a', '#6b3a22', '#c9b27a', '#3a4f6b', '#8a2c2c', '#d9c9a0'];
const CAKE_COLORS = ['#e8b4b8', '#c98b5a', '#f3e0b5', '#7a4a2e', '#b8d0a0', '#f1c6a8'];

function Bottles({ w, y, z, depth, p }: { w: number; y: number; z: number; depth: number; p: P }) {
  const n = few((w - 0.1) / 0.11, MAX_ON_SHELF);
  return Array.from({ length: n }, (_, i) => {
    const x = -w / 2 + 0.08 + (i * (w - 0.16)) / Math.max(1, n - 1);
    const tall = i % 3 === 1 ? 0.3 : 0.24;
    const m: MaterialProps = { color: BOTTLE_COLORS[i % BOTTLE_COLORS.length]!, roughness: 0.15, metalness: 0.1, opacity: 0.85 };
    return (
      <group key={i} position={[x, y, z + ((i % 2) - 0.5) * depth * 0.3]}>
        <Cyl p={[0, tall * 0.38, 0]} r={0.035} h={tall * 0.76} m={m} {...p} seg={12} />
        <Cyl p={[0, tall * 0.88, 0]} r={0.012} r2={0.03} h={tall * 0.24} m={m} {...p} seg={10} />
      </group>
    );
  });
}

function Cups({ w, y, z, p }: { w: number; y: number; z: number; p: P }) {
  const n = few((w - 0.1) / 0.13, MAX_ON_SHELF);
  return Array.from({ length: n }, (_, i) => {
    const x = -w / 2 + 0.07 + (i * (w - 0.14)) / Math.max(1, n - 1);
    return <Cyl key={i} p={[x, y + 0.045, z]} r={0.04} r2={0.032} h={0.09} m={MAT.ceramic} {...p} seg={14} />;
  });
}

/** Vertical fluted (reeded) front, very common on contemporary café counters. */
function Fluting({ w, h, y, z, m, p }: { w: number; h: number; y: number; z: number; m: MaterialProps; p: P }) {
  const n = few(w / 0.06, 80);
  return Array.from({ length: n }, (_, i) => (
    <Cyl key={i} p={[-w / 2 + (i + 0.5) * (w / n), y, z]} r={w / n / 2} h={h} m={m} {...p} seg={10} />
  ));
}

/**
 * Procedural model for an item in its local frame: origin at the floor centre,
 * x along width, z along depth (+z is the front, -z the back), y up.
 */
export function itemModel(item: Item, hl: boolean): ReactNode {
  const { width: w, depth: d, height: h } = item;
  const p = { hl };
  switch (item.type) {
    case 'column':
      return <Box p={[0, h / 2, 0]} s={[w, h, d]} m={MAT.plaster} {...p} />;
    case 'round-column':
      return <Cyl p={[0, h / 2, 0]} r={w / 2} h={h} m={MAT.plaster} {...p} />;
    case 'stairs': {
      const n = stepCount(item);
      const tread = d / n;
      return Array.from({ length: n }, (_, i) => {
        const top = ((i + 1) * h) / n;
        return <Box key={i} p={[0, top / 2, d / 2 - (i + 0.5) * tread]} s={[w, top, tread]} m={MAT.stone} {...p} />;
      });
    }
    case 'chair': {
      const seat = 0.46;
      return (
        <>
          <Legs w={w} d={d} h={seat - 0.03} t={0.035} m={MAT.walnut} taper={0.6} {...p} />
          <RBox p={[0, seat - 0.02, 0.01]} s={[w, 0.05, d - 0.02]} m={MAT.fabric} radius={0.02} {...p} />
          {[-1, 1].map((s) => (
            <Box key={s} p={[s * (w / 2 - 0.035), (seat + h) / 2, -d / 2 + 0.03]} s={[0.03, h - seat, 0.03]} m={MAT.walnut} {...p} />
          ))}
          <RBox p={[0, h - 0.12, -d / 2 + 0.03]} s={[w - 0.02, 0.2, 0.035]} m={MAT.walnut} radius={0.015} {...p} />
        </>
      );
    }
    case 'bistro-chair': {
      const seat = 0.46;
      const r = Math.min(w, d) / 2;
      return (
        <>
          <Legs w={w * 0.85} d={d * 0.85} h={seat - 0.03} t={0.022} m={MAT.black} taper={0.8} {...p} />
          <Cyl p={[0, seat - 0.02, 0.02]} r={r} h={0.04} m={MAT.rattan} {...p} />
          <Cyl p={[0, 0.2, 0.02]} r={r * 0.75} h={0.012} m={MAT.black} {...p} seg={20} />
          {[-1, 1].map((s) => (
            <Cyl key={s} p={[s * r * 0.8, (seat + h - r * 0.8) / 2, -d / 2 + 0.05]} r={0.011} h={h - seat - r * 0.8} m={MAT.black} {...p} />
          ))}
          <Arc p={[0, h - r * 0.8, -d / 2 + 0.05]} radius={r * 0.8} tube={0.012} m={MAT.black} {...p} />
          <Arc p={[0, h - r * 0.8 - 0.06, -d / 2 + 0.05]} radius={r * 0.55} tube={0.009} m={MAT.black} {...p} />
        </>
      );
    }
    case 'stool':
      return (
        <>
          <Cyl p={[0, h - 0.03, 0]} r={w / 2} h={0.05} m={MAT.walnut} {...p} />
          <Cyl p={[0, (h - 0.05) / 2, 0]} r={0.025} h={h - 0.05} m={MAT.black} {...p} />
          <mesh position={[0, 0.28, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[w * 0.33, 0.01, 8, 28]} />
            <Mat m={MAT.brass} />
          </mesh>
          <Cyl p={[0, 0.012, 0]} r={w * 0.42} h={0.024} m={MAT.black} {...p} />
        </>
      );
    case 'bench':
    case 'armchair':
    case 'sofa': {
      const seat = 0.45;
      const upholstery = item.type === 'bench' ? MAT.leather : item.type === 'armchair' ? MAT.velvet : MAT.fabric;
      const arm = item.type === 'bench' ? 0 : Math.min(0.16, w * 0.14);
      const inner = w - 2 * arm;
      const cushions = few(inner / 0.7, 8);
      const cw = inner / cushions;
      return (
        <>
          <Box p={[0, 0.06, 0]} s={[w - 0.04, 0.12, d - 0.06]} m={MAT.walnut} {...p} />
          <RBox p={[0, 0.22, 0.01]} s={[w, 0.2, d - 0.02]} m={upholstery} radius={0.04} {...p} />
          {Array.from({ length: cushions }, (_, i) => (
            <RBox key={i} p={[-inner / 2 + (i + 0.5) * cw, seat - 0.06, 0.05]} s={[cw - 0.012, 0.13, d - 0.2]} m={upholstery} radius={0.05} {...p} />
          ))}
          <RBox p={[0, (seat + h) / 2 - 0.02, -d / 2 + 0.1]} s={[inner, h - seat + 0.1, 0.18]} m={upholstery} radius={0.06} {...p} />
          {arm > 0 &&
            [-1, 1].map((s) => <RBox key={s} p={[s * (w / 2 - arm / 2), 0.33, 0]} s={[arm, 0.62, d]} m={upholstery} radius={0.05} {...p} />)}
        </>
      );
    }
    case 'table-round':
      return (
        <>
          <Cyl p={[0, h - 0.015, 0]} r={w / 2} h={0.03} m={MAT.marble} {...p} seg={40} />
          <Cyl p={[0, h - 0.04, 0]} r={w * 0.15} h={0.02} m={MAT.black} {...p} />
          <Cyl p={[0, (h - 0.04) / 2, 0]} r={0.03} h={h - 0.04} m={MAT.black} {...p} />
          <Cyl p={[0, 0.02, 0]} r={Math.min(0.24, w * 0.34)} r2={Math.min(0.26, w * 0.36)} h={0.04} m={MAT.black} {...p} seg={32} />
        </>
      );
    case 'table-square':
    case 'table-long':
      return (
        <>
          <RBox p={[0, h - 0.02, 0]} s={[w, 0.04, d]} m={MAT.oak} radius={0.01} {...p} />
          <Legs w={w} d={d} h={h - 0.04} t={0.045} m={MAT.walnut} inset={0.05} taper={0.65} {...p} />
        </>
      );
    case 'cafe-counter': {
      const body = Math.min(d, 0.55);
      const bz = d / 2 - body / 2;
      const work = d - body;
      return (
        <>
          <Box p={[0, (h - 0.04) / 2 + 0.05, bz]} s={[w - 0.02, h - 0.14, body - 0.04]} m={MAT.walnut} {...p} />
          <Fluting w={w - 0.04} h={h - 0.2} y={(h - 0.2) / 2 + 0.1} z={d / 2 - 0.035} m={MAT.walnut} p={p} />
          <Box p={[0, 0.05, bz - 0.02]} s={[w - 0.06, 0.1, body - 0.08]} m={MAT.black} {...p} />
          <Box p={[0, h - 0.02, bz + 0.02]} s={[w + 0.04, 0.04, body + 0.06]} m={MAT.marble} {...p} />
          <Box p={[0, h - 0.05, d / 2 + 0.03]} s={[w - 0.1, 0.008, 0.01]} m={MAT.led} {...p} />
          <BarX p={[0, 0.22, d / 2 + 0.12]} r={0.022} len={w - 0.2} m={MAT.brass} {...p} />
          {[-1, 0, 1].map((s) => (
            <Box key={s} p={[s * (w / 2 - 0.15), 0.22, d / 2 + 0.05]} s={[0.02, 0.02, 0.14]} m={MAT.brass} {...p} />
          ))}
          {work > 0.1 && (
            <>
              <Box p={[0, 0.44, -d / 2 + work / 2]} s={[w - 0.02, 0.88, work - 0.02]} m={MAT.white} {...p} />
              <Box p={[0, 0.9, -d / 2 + work / 2]} s={[w, 0.03, work]} m={MAT.steel} {...p} />
            </>
          )}
        </>
      );
    }
    case 'cash-register':
      return (
        <>
          <Box p={[0, h * 0.18, 0]} s={[w, h * 0.36, d]} m={MAT.black} {...p} />
          <Box p={[0, h * 0.4, d * 0.15]} s={[w * 0.9, 0.03, d * 0.5]} m={MAT.steel} {...p} />
          <Box p={[0, h * 0.72, -d * 0.2]} s={[w * 0.7, h * 0.5, 0.03]} m={MAT.black} {...p} />
        </>
      );
    case 'base-cabinet': {
      // Carcass with a kick plinth and two inner shelves, closed by one door per ~45 cm, to stand under a countertop.
      const t = 0.025;
      const kick = 0.1;
      const shelfYs = [kick + (h - kick - t) / 3, kick + (2 * (h - kick - t)) / 3];
      const doors = Math.min(12, Math.max(1, Math.round(w / 0.45)));
      const gap = 0.004;
      const doorW = (w - gap * (doors + 1)) / doors;
      return (
        <>
          <Box p={[0, kick / 2, -0.02]} s={[w - 0.04, kick, d - 0.06]} m={MAT.black} {...p} />
          <Box p={[-w / 2 + t / 2, (h + kick) / 2, 0]} s={[t, h - kick, d]} m={MAT.walnut} {...p} />
          <Box p={[w / 2 - t / 2, (h + kick) / 2, 0]} s={[t, h - kick, d]} m={MAT.walnut} {...p} />
          <Box p={[0, (h + kick) / 2, -d / 2 + 0.01]} s={[w - 2 * t, h - kick, 0.02]} m={MAT.oak} {...p} />
          <Box p={[0, kick + t / 2, 0]} s={[w - 2 * t, t, d - 0.02]} m={MAT.oak} {...p} />
          <Box p={[0, h - t / 2, 0]} s={[w, t, d]} m={MAT.walnut} {...p} />
          {shelfYs.map((y) => (
            <Box key={y} p={[0, y, -0.01]} s={[w - 2 * t, 0.02, d - 0.04]} m={MAT.oak} {...p} />
          ))}
          {Array.from({ length: doors }, (_, i) => {
            const x = -w / 2 + gap + (i + 0.5) * doorW + i * gap;
            // Handles sit on the edge facing the neighbouring door (or the free edge, for a single door).
            const side = doors === 1 ? 1 : i < doors / 2 ? 1 : -1;
            return (
              <group key={i}>
                <Box p={[x, (h + kick) / 2, d / 2 - 0.01]} s={[doorW, h - kick - 2 * gap, 0.02]} m={MAT.walnut} {...p} />
                <Box p={[x, (h + kick) / 2, d / 2 - 0.0125]} s={[doorW - 0.07, h - kick - 0.09, 0.004]} m={MAT.oak} {...p} />
                <Box p={[x + side * (doorW / 2 - 0.04), h * 0.6, d / 2 + 0.02]} s={[0.012, 0.16, 0.014]} m={MAT.brass} {...p} />
              </group>
            );
          })}
        </>
      );
    }
    case 'counter':
    case 'sideboard':
      return (
        <>
          <Box p={[0, (h - 0.04) / 2, 0.02]} s={[w - 0.04, h - 0.04, d - 0.04]} m={MAT.walnut} {...p} />
          <Box p={[0, h - 0.02, 0]} s={[w, 0.04, d]} m={MAT.marble} {...p} />
          <Box p={[0, 0.05, d / 2 - 0.03]} s={[w - 0.04, 0.1, 0.02]} m={MAT.black} {...p} />
        </>
      );
    case 'back-bar': {
      const base = 0.9;
      const shelves = [1.3, 1.7, 2.1].filter((y) => y < h - 0.05);
      return (
        <>
          <Box p={[0, base / 2, 0]} s={[w, base, d]} m={MAT.walnut} {...p} />
          <Box p={[0, base + 0.02, 0.01]} s={[w + 0.02, 0.04, d + 0.02]} m={MAT.marble} {...p} />
          <Box p={[0, (base + h) / 2, -d / 2 + 0.01]} s={[w, h - base, 0.02]} m={MAT.greenPaint} {...p} />
          {shelves.map((y) => (
            <group key={y}>
              <Box p={[0, y, -d / 2 + 0.14]} s={[w - 0.04, 0.03, 0.26]} m={MAT.oak} {...p} />
              <Box p={[0, y - 0.03, -d / 2 + 0.26]} s={[w - 0.06, 0.006, 0.01]} m={MAT.led} {...p} />
              {y === shelves[0] ? <Cups w={w - 0.1} y={y + 0.015} z={-d / 2 + 0.14} p={p} /> : <Bottles w={w - 0.1} y={y + 0.015} z={-d / 2 + 0.14} depth={0.2} p={p} />}
            </group>
          ))}
          {[-1, 1].map((s) => (
            <Box key={s} p={[s * (w / 2 - 0.015), (base + h) / 2, -d / 2 + 0.14]} s={[0.03, h - base, 0.28]} m={MAT.brass} {...p} />
          ))}
        </>
      );
    }
    case 'pastry-vitrine': {
      const base = Math.min(0.85, h * 0.62);
      const top = h - base;
      const glassD = d - 0.1;
      const cakes = few((w - 0.2) / 0.22, 12);
      return (
        <>
          <Box p={[0, base / 2, 0]} s={[w, base, d]} m={MAT.walnut} {...p} />
          <Box p={[0, base + 0.015, 0]} s={[w, 0.03, d]} m={MAT.marble} {...p} />
          {/* Sloped front glass, top glass and sides */}
          <Box p={[0, base + top / 2, d / 2 - 0.12]} s={[w - 0.04, top / Math.cos(0.35), 0.012]} r={[-0.35, 0, 0]} m={MAT.glass} {...p} />
          <Box p={[0, h - 0.01, -0.06]} s={[w - 0.04, 0.012, glassD - 0.18]} m={MAT.glass} {...p} />
          {[-1, 1].map((s) => (
            <Box key={s} p={[s * (w / 2 - 0.015), base + top / 2, -0.02]} s={[0.012, top, glassD - 0.06]} m={MAT.glass} {...p} />
          ))}
          <Box p={[0, h - 0.025, -0.06]} s={[w - 0.06, 0.008, 0.02]} m={MAT.led} {...p} />
          <Box p={[0, base + top * 0.5, -0.06]} s={[w - 0.08, 0.01, glassD - 0.3]} m={MAT.glass} {...p} />
          {[base + 0.03, base + top * 0.5].map((y, row) =>
            Array.from({ length: cakes }, (_, i) => (
              <group key={`${row}-${i}`} position={[-w / 2 + 0.16 + (i * (w - 0.32)) / Math.max(1, cakes - 1), y, -0.06]}>
                <Cyl p={[0, 0.005, 0]} r={0.1} h={0.01} m={MAT.ceramic} {...p} seg={20} />
                <Cyl p={[0, 0.045, 0]} r={0.075} h={0.07} m={{ color: CAKE_COLORS[(i + row * 2) % CAKE_COLORS.length]!, roughness: 0.7 }} {...p} seg={20} />
              </group>
            )),
          )}
        </>
      );
    }
    case 'display-vitrine':
    case 'glass-cabinet': {
      const shelves = [0.45, 0.85, 1.25, 1.6].filter((y) => y < h - 0.1);
      return (
        <>
          <Box p={[0, 0.05, 0]} s={[w, 0.1, d]} m={MAT.black} {...p} />
          <Box p={[0, h - 0.03, 0]} s={[w, 0.06, d]} m={MAT.black} {...p} />
          <Box p={[0, h - 0.065, 0]} s={[w - 0.06, 0.006, d - 0.06]} m={MAT.led} {...p} />
          {[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sz]) => (
            <Box key={`${sx}${sz}`} p={[sx! * (w / 2 - 0.015), h / 2, sz! * (d / 2 - 0.015)]} s={[0.03, h, 0.03]} m={MAT.brass} {...p} />
          ))}
          <Box p={[0, h / 2 + 0.02, d / 2 - 0.01]} s={[w - 0.04, h - 0.16, 0.01]} m={MAT.glass} {...p} />
          <Box p={[0, h / 2 + 0.02, -d / 2 + 0.01]} s={[w - 0.04, h - 0.16, 0.01]} m={MAT.glass} {...p} />
          {[-1, 1].map((s) => (
            <Box key={s} p={[s * (w / 2 - 0.01), h / 2 + 0.02, 0]} s={[0.01, h - 0.16, d - 0.04]} m={MAT.glass} {...p} />
          ))}
          {shelves.map((y, i) => (
            <group key={y}>
              <Box p={[0, y, 0]} s={[w - 0.05, 0.01, d - 0.05]} m={MAT.glass} {...p} />
              {i % 2 === 0 ? <Cups w={w - 0.1} y={y + 0.005} z={0} p={p} /> : <Bottles w={w - 0.1} y={y + 0.005} z={0} depth={d * 0.6} p={p} />}
            </group>
          ))}
        </>
      );
    }
    case 'drinks-fridge': {
      const shelves = few((h - 0.5) / 0.3, 8);
      return (
        <>
          <Box p={[0, h / 2, -0.02]} s={[w, h, d - 0.04]} m={MAT.black} {...p} />
          <Box p={[0, h - 0.11, d / 2 - 0.015]} s={[w - 0.04, 0.16, 0.01]} m={{ color: '#c2673f', emissive: '#e07a4a', emissiveIntensity: 0.8 }} {...p} />
          <Box p={[0, (h - 0.25) / 2 + 0.06, d / 2 - 0.08]} s={[w - 0.1, h - 0.35, 0.01]} m={{ color: '#f2f6f7', emissive: '#e8f2f5', emissiveIntensity: 0.5 }} {...p} />
          {Array.from({ length: shelves }, (_, i) => {
            const y = 0.12 + (i * (h - 0.5)) / shelves;
            return (
              <group key={i}>
                <Box p={[0, y, 0.05]} s={[w - 0.1, 0.01, d - 0.2]} m={MAT.steel} {...p} />
                <Bottles w={w - 0.12} y={y + 0.005} z={0.1} depth={0.1} p={p} />
              </group>
            );
          })}
          <Box p={[0, (h - 0.25) / 2 + 0.06, d / 2 - 0.005]} s={[w - 0.04, h - 0.3, 0.01]} m={MAT.glass} {...p} />
          <Box p={[w / 2 - 0.06, h * 0.5, d / 2 + 0.02]} s={[0.02, 0.5, 0.03]} m={MAT.steel} {...p} />
        </>
      );
    }
    case 'espresso-machine': {
      const groups = w > 0.6 ? [-0.22, 0, 0.22] : [-0.12, 0.12];
      return (
        <>
          <RBox p={[0, h * 0.5, -0.04]} s={[w, h * 0.8, d - 0.08]} m={MAT.steel} radius={0.04} {...p} />
          <Box p={[0, h * 0.92, -0.06]} s={[w * 0.92, h * 0.04, d * 0.72]} m={MAT.black} {...p} />
          <Box p={[0, 0.02, d / 2 - 0.1]} s={[w * 0.9, 0.04, 0.2]} m={MAT.darkSteel} {...p} />
          {groups.map((x) => (
            <group key={x} position={[x * w, h * 0.55, d / 2 - 0.1]}>
              <Cyl p={[0, 0, 0]} r={0.045} h={0.06} m={MAT.steel} {...p} />
              <BarX p={[0, -0.04, 0.06]} r={0.012} len={0.16} m={MAT.black} {...p} />
              <Cyl p={[0, -0.04, 0]} r={0.035} h={0.03} m={MAT.steel} {...p} />
            </group>
          ))}
          {[-1, 1].map((s) => (
            <Cyl key={s} p={[s * (w / 2 - 0.05), h * 0.4, d / 2 - 0.06]} r={0.007} h={h * 0.4} m={MAT.steel} {...p} />
          ))}
          {[-0.25, -0.08, 0.08, 0.25].map((x) => (
            <Cyl key={x} p={[x * w, h * 0.94 + 0.04, -0.06]} r={0.035} r2={0.028} h={0.07} m={MAT.ceramic} {...p} seg={14} />
          ))}
        </>
      );
    }
    case 'coffee-grinder':
      return (
        <>
          <RBox p={[0, 0.03, 0]} s={[w * 0.92, 0.06, d * 0.9]} m={MAT.darkSteel} radius={0.012} {...p} />
          <RBox p={[0, h * 0.3, -0.02]} s={[w * 0.78, h * 0.5, d * 0.6]} m={MAT.black} radius={0.03} {...p} />
          <Cyl p={[0, h * 0.42, d * 0.2]} r={0.045} h={0.07} m={MAT.steel} {...p} rot={[Math.PI / 2, 0, 0]} />
          <Cyl p={[0, h * 0.14, d * 0.34]} r={0.035} r2={0.03} h={0.05} m={MAT.steel} {...p} />
          <Cyl p={[0, h * 0.7, -0.02]} r={w * 0.24} r2={w * 0.44} h={h * 0.38} m={MAT.black} {...p} seg={28} />
          <Cyl p={[0, h * 0.9, -0.02]} r={w * 0.4} r2={w * 0.4} h={0.02} m={MAT.steel} {...p} seg={28} />
          <Cyl p={[0, h * 0.97, -0.02]} r={w * 0.38} r2={w * 0.38} h={0.03} m={MAT.black} {...p} seg={28} />
          <Box p={[0, h * 0.2, d * 0.28]} s={[w * 0.5, 0.03, 0.1]} m={MAT.steel} {...p} />
        </>
      );
    case 'blender': {
      const jar = Math.min(w, d) * 0.9;
      return (
        <>
          <RBox p={[0, h * 0.14, 0]} s={[w * 0.82, h * 0.28, d * 0.95]} m={MAT.black} radius={0.03} {...p} />
          <Cyl p={[0, h * 0.3, d * 0.3]} r={0.012} h={0.014} m={MAT.steel} {...p} rot={[Math.PI / 2, 0, 0]} />
          <Cyl p={[0, h * 0.6, 0]} r={jar * 0.46} r2={jar * 0.5} h={h * 0.58} m={MAT.glass} {...p} seg={28} />
          <Cyl p={[0, h * 0.94, 0]} r={jar * 0.5} h={0.035} m={MAT.black} {...p} seg={28} />
          <Box p={[w * 0.46, h * 0.62, 0]} s={[0.025, h * 0.34, 0.03]} m={MAT.black} {...p} />
        </>
      );
    }
    case 'teapot': {
      const r = d / 2;
      return (
        <>
          <Cyl p={[0, 0.008, 0]} r={r * 0.62} r2={r * 0.7} h={0.016} m={MAT.chrome} {...p} seg={28} />
          <Sphere p={[0, h * 0.3, 0]} r={r} scale={[1, 0.82, 1]} m={MAT.chrome} {...p} />
          <Cyl p={[0, h * 0.58, 0]} r={r * 0.52} r2={r * 0.7} h={h * 0.22} m={MAT.chrome} {...p} seg={28} />
          <Cyl p={[0, h * 0.7, 0]} r={r * 0.56} h={0.012} m={MAT.brass} {...p} seg={28} />
          <Sphere p={[0, h * 0.76, 0]} r={r * 0.52} scale={[1, 0.7, 1]} m={MAT.chrome} {...p} />
          <Sphere p={[0, h * 0.9, 0]} r={0.018} m={MAT.brass} {...p} />
          {/* Long curved spout on the +x side, rising from the belly to above the lid. */}
          <Cyl p={[r * 1.15, h * 0.4, 0]} r={0.011} r2={0.02} h={h * 0.36} m={MAT.chrome} {...p} rot={[0, 0, -0.5]} seg={14} />
          <Cyl p={[r * 1.55, h * 0.64, 0]} r={0.009} r2={0.011} h={h * 0.3} m={MAT.chrome} {...p} rot={[0, 0, -0.1]} seg={14} />
          <Cyl p={[r * 1.62, h * 0.8, 0]} r={0.013} r2={0.009} h={0.02} m={MAT.brass} {...p} rot={[0, 0, 0.45]} seg={14} />
          {/* Handle on the -x side. */}
          <mesh position={[-r * 1.05, h * 0.46, 0]} rotation={[0, 0, Math.PI / 2 + 0.15]} castShadow>
            <torusGeometry args={[h * 0.2, 0.008, 8, 24, Math.PI]} />
            <Mat m={MAT.chrome} />
          </mesh>
        </>
      );
    }
    case 'sofa-u': {
      // One continuous U: a back along the far side, an arm at each end that reaches towards the front.
      const seat = 0.44;
      const arm = Math.min(0.85, w * 0.27);
      const back = 0.28;
      const inner = w - 2 * arm;
      const armLen = d;
      // The middle seat is shallower than the arms: the open space between them is the pit of the U.
      const centre = Math.min(d, back + 0.66);
      const upholstery = MAT.fabric;
      const cush = few(inner / 0.8, 5);
      const cw = inner / cush;
      const armCush = few((armLen - back) / 0.8, 3);
      const acl = (armLen - back) / armCush;
      return (
        <>
          <Box p={[0, 0.05, -d / 2 + centre / 2]} s={[w - 0.06, 0.1, centre - 0.04]} m={MAT.walnut} {...p} />
          {[-1, 1].map((s) => (
            <Box key={`f${s}`} p={[s * (w / 2 - arm / 2), 0.05, 0]} s={[arm - 0.06, 0.1, d - 0.06]} m={MAT.walnut} {...p} />
          ))}
          <RBox p={[0, 0.22, -d / 2 + centre / 2]} s={[w, 0.24, centre]} m={upholstery} radius={0.05} {...p} />
          {[-1, 1].map((s) => (
            <RBox key={`a${s}`} p={[s * (w / 2 - arm / 2), 0.22, 0]} s={[arm, 0.24, d]} m={upholstery} radius={0.05} {...p} />
          ))}
          {Array.from({ length: cush }, (_, i) => (
            <RBox key={i} p={[-inner / 2 + (i + 0.5) * cw, seat - 0.03, -d / 2 + back + (centre - back) / 2]} s={[cw - 0.015, 0.14, centre - back - 0.02]} m={upholstery} radius={0.05} {...p} />
          ))}
          {[-1, 1].map((s) =>
            Array.from({ length: armCush }, (_, i) => (
              <RBox key={`${s}${i}`} p={[s * (w / 2 - arm / 2), seat - 0.03, -d / 2 + back + (i + 0.5) * acl]} s={[arm - 0.04, 0.14, acl - 0.015]} m={upholstery} radius={0.05} {...p} />
            )),
          )}
          <RBox p={[0, (0.22 + h) / 2 + 0.02, -d / 2 + back / 2]} s={[w, h - 0.2, back]} m={upholstery} radius={0.08} {...p} />
          {[-1, 1].map((s) => (
            <RBox key={s} p={[s * (w / 2 - 0.09), 0.3, 0.02]} s={[0.18, 0.5, d - 0.04]} m={upholstery} radius={0.07} {...p} />
          ))}
        </>
      );
    }
    case 'tea-station':
      return (
        <>
          <Box p={[0, 0.04, 0]} s={[w, 0.08, d]} m={MAT.darkSteel} {...p} />
          <Cyl p={[-w * 0.2, 0.08 + h * 0.35, 0]} r={Math.min(w, d) * 0.28} h={h * 0.7} m={MAT.brass} {...p} />
          <Sphere p={[-w * 0.2, 0.08 + h * 0.72, 0]} r={Math.min(w, d) * 0.12} m={MAT.brass} {...p} />
          <Cyl p={[w * 0.25, 0.08 + 0.08, 0]} r={0.06} r2={0.08} h={0.16} m={MAT.steel} {...p} />
          {[-0.05, 0.05].map((x) => (
            <Cyl key={x} p={[w * 0.25 + x * 2, 0.08 + 0.04, d * 0.3]} r={0.025} r2={0.02} h={0.08} m={{ ...MAT.glass, opacity: 0.6, color: '#d8b46a' }} {...p} seg={12} />
          ))}
        </>
      );
    case 'pos':
      return (
        <>
          <Box p={[0, 0.03, 0.05]} s={[w * 0.8, 0.06, d * 0.6]} m={MAT.black} {...p} />
          <Cyl p={[0, 0.1, -0.02]} r={0.02} h={0.12} m={MAT.darkSteel} {...p} />
          <Box p={[0, 0.06 + h * 0.4, -0.02]} s={[w, h * 0.65, 0.03]} m={MAT.screen} r={[-0.25, 0, 0]} {...p} />
        </>
      );
    case 'glass-washer':
    case 'fridge':
      return (
        <>
          <RBox p={[0, h / 2, 0]} s={[w, h, d]} m={MAT.steel} radius={0.015} {...p} />
          <BarX p={[0, h * 0.82, d / 2 + 0.03]} r={0.012} len={w * 0.6} m={MAT.darkSteel} {...p} />
          <Box p={[0, 0.05, d / 2 + 0.001]} s={[w - 0.02, 0.1, 0.004]} m={MAT.black} {...p} />
        </>
      );
    case 'sink':
      return (
        <>
          <Box p={[0, (h - 0.04) / 2, 0]} s={[w, h - 0.04, d]} m={MAT.steel} {...p} />
          <Box p={[0, h - 0.02, 0]} s={[w, 0.04, d]} m={MAT.steel} {...p} />
          <Box p={[w * 0.15, h - 0.035, 0.02]} s={[w * 0.45, 0.02, d * 0.6]} m={MAT.darkSteel} {...p} />
          <Cyl p={[w * 0.15, h + 0.15, -d * 0.35]} r={0.015} h={0.3} m={MAT.steel} {...p} />
          <BarX p={[w * 0.15, h + 0.3, -d * 0.25]} r={0.012} len={0.2} m={MAT.steel} {...p} />
        </>
      );
    case 'toilet': {
      // Close-coupled toilet: cistern against the wall (back is -z), bowl and seat to the front.
      const bowlH = Math.min(0.42, h * 0.52);
      const tankD = Math.min(0.2, d * 0.3);
      const bowlD = d - tankD;
      const bowlZ = -d / 2 + tankD + bowlD / 2 - 0.02;
      return (
        <>
          <Cyl p={[0, bowlH * 0.42, bowlZ - 0.04]} r={w * 0.3} r2={w * 0.36} h={bowlH * 0.84} m={MAT.ceramic} {...p} />
          <Sphere p={[0, bowlH * 0.78, bowlZ]} r={1} scale={[w / 2, bowlH * 0.32, bowlD / 2]} m={MAT.ceramic} {...p} />
          <Sphere p={[0, bowlH + 0.02, bowlZ + 0.01]} r={1} scale={[w * 0.47, 0.022, bowlD * 0.47]} m={MAT.white} {...p} />
          <Sphere p={[0, bowlH + 0.045, bowlZ + 0.01]} r={1} scale={[w * 0.44, 0.012, bowlD * 0.44]} m={MAT.white} {...p} />
          <RBox p={[0, bowlH + (h - bowlH) / 2, -d / 2 + tankD / 2]} s={[w * 0.98, h - bowlH, tankD]} m={MAT.ceramic} radius={0.03} {...p} />
          <Cyl p={[0, h + 0.004, -d / 2 + tankD / 2]} r={0.028} h={0.012} m={MAT.chrome} {...p} />
        </>
      );
    }
    case 'washbasin': {
      const basinH = 0.16;
      return (
        <>
          <Cyl p={[0, (h - basinH) / 2, -d * 0.15]} r={w * 0.14} r2={w * 0.18} h={h - basinH} m={MAT.ceramic} {...p} />
          <RBox p={[0, h - basinH / 2, 0]} s={[w, basinH, d]} m={MAT.ceramic} radius={0.05} {...p} />
          <Sphere p={[0, h - 0.005, 0.02]} r={1} scale={[w * 0.38, 0.012, d * 0.32]} m={{ color: '#d9dcde', roughness: 0.15 }} {...p} />
          <Cyl p={[0, h + 0.09, -d / 2 + 0.07]} r={0.016} h={0.18} m={MAT.chrome} {...p} />
          <BarX p={[0, h + 0.17, -d / 2 + 0.07]} r={0.01} len={0.05} m={MAT.chrome} {...p} />
          <mesh position={[0, h + 0.175, -d / 2 + 0.13]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.011, 0.011, 0.12, 10]} />
            <Mat m={MAT.chrome} highlight={p.hl} />
          </mesh>
        </>
      );
    }
    case 'urinal':
      return (
        <>
          <RBox p={[0, h / 2, -d * 0.1]} s={[w, h, d * 0.8]} m={MAT.ceramic} radius={0.08} {...p} />
          <Sphere p={[0, h * 0.4, d * 0.12]} r={1} scale={[w * 0.4, h * 0.36, d * 0.3]} m={MAT.ceramic} {...p} />
          <Cyl p={[0, h + 0.09, -d / 2 + 0.04]} r={0.014} h={0.18} m={MAT.chrome} {...p} />
        </>
      );
    case 'mirror':
      return (
        <>
          <Box p={[0, h / 2, -d / 2 + 0.008]} s={[w, h, 0.016]} m={MAT.brass} {...p} />
          <Box p={[0, h / 2, -d / 2 + 0.018]} s={[w - 0.04, h - 0.04, 0.006]} m={MAT.mirror} {...p} />
        </>
      );
    case 'hand-dryer':
      return (
        <>
          <RBox p={[0, h * 0.55, 0]} s={[w, h * 0.9, d]} m={MAT.white} radius={0.04} {...p} />
          <Box p={[0, h * 0.08, d * 0.15]} s={[w * 0.5, h * 0.06, d * 0.4]} m={MAT.darkSteel} {...p} />
        </>
      );
    case 'water-softener':
      return (
        <>
          <Cyl p={[0, h * 0.42, 0]} r={w / 2} h={h * 0.84} m={MAT.white} {...p} />
          <Cyl p={[0, h * 0.92, 0]} r={w * 0.42} h={h * 0.16} m={{ color: '#5d86a6', roughness: 0.5 }} {...p} />
        </>
      );
    case 'shelf':
      return (
        <>
          {[-1, 1].map((s) => (
            <Box key={s} p={[s * (w / 2 - 0.02), h / 2, 0]} s={[0.04, h, d]} m={MAT.black} {...p} />
          ))}
          {[0.1, 0.5, 0.9, 1.3, 1.7].filter((y) => y < h).map((y) => (
            <Box key={y} p={[0, y, 0]} s={[w - 0.04, 0.025, d]} m={MAT.oak} {...p} />
          ))}
        </>
      );
    case 'tv':
      return (
        <>
          <Box p={[0, h / 2, 0]} s={[w, h, d]} m={MAT.screen} {...p} />
          <Box p={[0, h / 2, d / 2 + 0.002]} s={[w - 0.03, h - 0.03, 0.002]} m={{ color: '#1f3a4f', roughness: 0.1, metalness: 0.3, emissive: '#16324a', emissiveIntensity: 0.5 }} {...p} />
        </>
      );
    case 'tv-stand': {
      const screen = 0.72;
      return (
        <>
          <Box p={[0, 0.015, 0]} s={[0.7, 0.03, d]} m={MAT.black} {...p} />
          <Box p={[0, (h - screen / 2) / 2, -0.06]} s={[0.08, h - screen / 2, 0.05]} m={MAT.black} {...p} />
          <Box p={[0, h - screen / 2, 0]} s={[w, screen, 0.06]} m={MAT.screen} {...p} />
          <Box p={[0, h - screen / 2, 0.032]} s={[w - 0.03, screen - 0.03, 0.002]} m={{ color: '#1f3a4f', roughness: 0.1, metalness: 0.3, emissive: '#16324a', emissiveIntensity: 0.5 }} {...p} />
        </>
      );
    }
    case 'neon-sign':
      return (
        <>
          <Box p={[0, h / 2, 0]} s={[w, h, d]} m={MAT.black} {...p} />
          <Box p={[0, h / 2, d / 2 + 0.003]} s={[w - 0.1, h * 0.35, 0.006]} m={{ color: '#ff5fa0', emissive: '#ff3d8a', emissiveIntensity: 1.2 }} {...p} />
        </>
      );
    case 'menu-board':
      return (
        <>
          <Box p={[0, h / 2, 0]} s={[w, h, d]} m={MAT.oak} {...p} />
          <Box p={[0, h / 2, d / 2 + 0.002]} s={[w - 0.08, h - 0.08, 0.004]} m={{ color: '#1f2523', roughness: 0.9 }} {...p} />
          {[0.25, 0.4, 0.55, 0.7].map((t) => (
            <Box key={t} p={[-w * 0.08, h * t, d / 2 + 0.005]} s={[w * 0.6, 0.012, 0.002]} m={{ color: '#e9e4d8', roughness: 0.9 }} {...p} />
          ))}
        </>
      );
    case 'person-seated':
    case 'guest-blue':
    case 'guest-talking':
    case 'guest-man':
      return <PersonModel item={item} kind="seated" hl={hl} />;
    case 'person-waiter':
      return <PersonModel item={item} kind="waiter" hl={hl} />;
    case 'person-barista':
      return <PersonModel item={item} kind="barista" hl={hl} />;
    case 'person-dishwasher':
      return <PersonModel item={item} kind="dishwasher" hl={hl} />;
    case 'downlight':
      return <Downlight hl={hl} />;
    case 'wall-sconce':
      return <WallSconce hl={hl} />;
    case 'coffered-ceiling':
      return <CofferedCeiling item={item} hl={hl} />;
    case 'pendant-lamp': {
      const cord = 0.8;
      const r = w / 2;
      return (
        <>
          <Cyl p={[0, h + cord / 2, 0]} r={0.004} h={cord} m={MAT.black} {...p} seg={6} />
          <Cyl p={[0, h - 0.03, 0]} r={0.03} h={0.06} m={MAT.brass} {...p} />
          <Cyl p={[0, h * 0.55, 0]} r={0.04} r2={r} h={h * 0.8} m={{ ...MAT.brass, roughness: 0.35 }} {...p} seg={32} />
          <Sphere p={[0, h * 0.18, 0]} r={0.05} m={MAT.led} {...p} />
        </>
      );
    }
    case 'ac-unit':
      return (
        <>
          <RBox p={[0, h / 2, 0]} s={[w, h, d]} m={MAT.white} radius={0.03} {...p} />
          <Box p={[0, 0.04, d / 2 - 0.03]} s={[w * 0.85, 0.02, 0.06]} m={{ color: '#d8dbd8', roughness: 0.5 }} {...p} />
        </>
      );
    case 'security-camera':
    case 'cctv':
      return (
        <>
          <Box p={[0, h * 0.8, -d / 2 + 0.02]} s={[0.06, 0.06, 0.04]} m={MAT.white} {...p} />
          <Cyl p={[0, h / 2, 0.02]} r={w / 2} h={d * 0.8} m={MAT.white} rot={[Math.PI / 2 - 0.35, 0, 0]} {...p} seg={16} />
        </>
      );
    case 'bed':
      return (
        <>
          <Box p={[0, 0.15, 0]} s={[w, 0.3, d]} m={MAT.walnut} {...p} />
          <RBox p={[0, 0.4, 0.02]} s={[w - 0.06, 0.22, d - 0.08]} m={MAT.linen} radius={0.06} {...p} />
          <RBox p={[0, h / 2 + 0.1, -d / 2 + 0.04]} s={[w, h - 0.2, 0.08]} m={MAT.velvet} radius={0.03} {...p} />
          {[-1, 1].map((s) => (
            <RBox key={s} p={[(s * w) / 4.4, 0.56, -d / 2 + 0.3]} s={[w * 0.38, 0.12, 0.35]} m={MAT.white} radius={0.05} {...p} />
          ))}
        </>
      );
    case 'plant': {
      const leaves: [number, number, number, number][] = [
        [0, 0.62, 0, 0.5],
        [-0.18, 0.55, 0.08, 0.36],
        [0.17, 0.58, -0.06, 0.38],
        [0.04, 0.78, 0.12, 0.34],
        [-0.08, 0.8, -0.14, 0.3],
      ];
      return (
        <>
          <Cyl p={[0, h * 0.15, 0]} r={w * 0.32} r2={w * 0.25} h={h * 0.3} m={MAT.terracotta} {...p} />
          <Cyl p={[0, h * 0.3, 0]} r={w * 0.34} h={0.03} m={MAT.terracotta} {...p} />
          {leaves.map(([x, y, z, r], i) => (
            <Sphere key={i} p={[x * w, y * h, z * w]} r={r * w} scale={[1, 1.15, 1]} m={i % 2 ? MAT.leafLight : MAT.leaf} {...p} />
          ))}
        </>
      );
    }
    case 'topiary':
      return (
        <>
          <Cyl p={[0, h * 0.11, 0]} r={w * 0.3} r2={w * 0.24} h={h * 0.22} m={MAT.terracotta} {...p} />
          <Cyl p={[0, h * 0.01 + h * 0.22, 0]} r={w * 0.32} h={0.03} m={MAT.terracotta} {...p} />
          <Cyl p={[0, h * 0.32, 0]} r={0.02} h={h * 0.2} m={MAT.trunk} {...p} />
          <Sphere p={[0, h * 0.64, 0]} r={w * 0.5} scale={[1, 1.1, 1]} m={MAT.leaf} {...p} />
        </>
      );
    case 'palm-planter':
      return (
        <>
          <Cyl p={[0, h * 0.09, 0]} r={w * 0.42} r2={w * 0.34} h={h * 0.18} m={MAT.stone} {...p} />
          <Cyl p={[0, h * 0.4, 0]} r={0.06} r2={0.09} h={h * 0.44} m={MAT.trunk} {...p} />
          {Array.from({ length: 7 }, (_, i) => {
            const a = (i / 7) * Math.PI * 2;
            return <Sphere key={i} p={[Math.cos(a) * w * 0.3, h * (0.76 + (i % 2) * 0.06), Math.sin(a) * w * 0.3]} r={w * 0.22} scale={[1, 0.55, 1]} m={i % 2 ? MAT.leafLight : MAT.leaf} {...p} />;
          })}
        </>
      );
    case 'olive-tree':
    case 'tree':
      return (
        <>
          <Cyl p={[0, h * 0.25, 0]} r={0.09} r2={0.13} h={h * 0.5} m={MAT.trunk} {...p} />
          <Sphere p={[0, h * 0.68, 0]} r={w / 2} scale={[1, 0.85, 1]} m={MAT.leaf} {...p} />
          <Sphere p={[w * 0.2, h * 0.78, w * 0.1]} r={w / 3} m={MAT.leafLight} {...p} />
        </>
      );
    case 'rug':
      return (
        <>
          <Box p={[0, 0.005, 0]} s={[w, 0.01, d]} m={{ color: '#b5603b', roughness: 1, tex: 'fabric' }} {...p} />
          <Box p={[0, 0.011, 0]} s={[w * 0.8, 0.002, d * 0.7]} m={{ color: '#ead7b8', roughness: 1, tex: 'fabric' }} {...p} />
        </>
      );
    case 'platform':
      return <Box p={[0, h / 2, 0]} s={[w, h, d]} m={MAT.stone} {...p} />;
    case 'block':
      return <Box p={[0, h / 2, 0]} s={[w, h, d]} m={MAT.stone} {...p} />;
    default:
      return <Box p={[0, h / 2, 0]} s={[w, h, d]} m={MAT.lightWood} {...p} />;
  }
}
