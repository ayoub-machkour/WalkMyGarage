import type { ReactNode } from 'react';
import { repeatCount } from '../../model/limits';
import type { Item } from '../../model/types';
import { Box, Cyl, Legs, MAT, Sphere } from './primitives';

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
      const n = Math.max(3, repeatCount(h / 0.175));
      const tread = d / n;
      return Array.from({ length: n }, (_, i) => {
        const top = ((i + 1) * h) / n;
        return <Box key={i} p={[0, top / 2, d / 2 - (i + 0.5) * tread]} s={[w, top, tread]} m={MAT.stone} {...p} />;
      });
    }
    case 'chair':
    case 'bistro-chair': {
      const seat = 0.46;
      const legs = item.type === 'bistro-chair' ? MAT.darkSteel : MAT.wood;
      return (
        <>
          <Legs w={w} d={d} h={seat - 0.03} t={item.type === 'bistro-chair' ? 0.02 : 0.035} m={legs} {...p} />
          <Box p={[0, seat - 0.015, 0]} s={[w, 0.03, d]} m={item.type === 'bistro-chair' ? MAT.lightWood : MAT.fabric} {...p} />
          <Box p={[0, (seat + h) / 2, -d / 2 + 0.02]} s={[w, h - seat, 0.03]} m={MAT.wood} {...p} />
        </>
      );
    }
    case 'stool':
      return (
        <>
          <Cyl p={[0, h - 0.02, 0]} r={w / 2} h={0.04} m={MAT.lightWood} {...p} />
          <Cyl p={[0, (h - 0.04) / 2, 0]} r={0.025} h={h - 0.04} m={MAT.darkSteel} {...p} />
          <Cyl p={[0, 0.01, 0]} r={w * 0.4} h={0.02} m={MAT.darkSteel} {...p} />
        </>
      );
    case 'bench':
    case 'armchair':
    case 'sofa': {
      const seat = 0.45;
      const upholstery = item.type === 'bench' ? MAT.leather : MAT.fabric;
      const arm = item.type === 'bench' ? 0 : Math.min(0.16, w * 0.12);
      return (
        <>
          <Box p={[0, 0.15, 0.02]} s={[w, 0.3, d - 0.04]} m={MAT.wood} {...p} />
          <Box p={[0, (seat + 0.3) / 2, 0.04]} s={[w - 2 * arm, seat - 0.3, d - 0.1]} m={upholstery} {...p} />
          <Box p={[0, (seat + h) / 2 - 0.02, -d / 2 + 0.09]} s={[w - 2 * arm, h - seat + 0.06, 0.16]} m={upholstery} {...p} />
          {arm > 0 &&
            [-1, 1].map((s) => <Box key={s} p={[s * (w / 2 - arm / 2), 0.32, 0]} s={[arm, 0.64, d]} m={upholstery} {...p} />)}
        </>
      );
    }
    case 'table-round':
      return (
        <>
          <Cyl p={[0, h - 0.02, 0]} r={w / 2} h={0.04} m={MAT.lightWood} {...p} />
          <Cyl p={[0, (h - 0.04) / 2, 0]} r={0.04} h={h - 0.04} m={MAT.darkSteel} {...p} />
          <Cyl p={[0, 0.015, 0]} r={Math.min(0.25, w * 0.35)} h={0.03} m={MAT.darkSteel} {...p} />
        </>
      );
    case 'table-square':
    case 'table-long':
      return (
        <>
          <Box p={[0, h - 0.02, 0]} s={[w, 0.04, d]} m={MAT.lightWood} {...p} />
          <Legs w={w} d={d} h={h - 0.04} t={0.045} m={MAT.wood} inset={0.05} {...p} />
        </>
      );
    case 'counter':
      return (
        <>
          <Box p={[0, (h - 0.04) / 2, 0.02]} s={[w - 0.04, h - 0.04, d - 0.04]} m={MAT.wood} {...p} />
          <Box p={[0, h - 0.02, 0]} s={[w, 0.04, d]} m={MAT.stone} {...p} />
          <Box p={[0, 0.05, d / 2 - 0.03]} s={[w - 0.04, 0.1, 0.02]} m={MAT.darkSteel} {...p} />
        </>
      );
    case 'espresso-machine':
      return (
        <>
          <Box p={[0, h * 0.45, 0]} s={[w, h * 0.9, d]} m={MAT.steel} {...p} />
          <Box p={[0, h * 0.95, -d * 0.1]} s={[w * 0.9, h * 0.1, d * 0.7]} m={MAT.darkSteel} {...p} />
          {[-0.25, 0.25].map((s) => (
            <Cyl key={s} p={[s * w, h * 0.35, d / 2 + 0.03]} r={0.03} h={0.06} m={MAT.darkSteel} {...p} />
          ))}
        </>
      );
    case 'tea-station':
      return (
        <>
          <Box p={[0, 0.04, 0]} s={[w, 0.08, d]} m={MAT.darkSteel} {...p} />
          <Cyl p={[-w * 0.2, 0.08 + h * 0.35, 0]} r={Math.min(w, d) * 0.28} h={h * 0.7} m={MAT.steel} {...p} />
          <Cyl p={[w * 0.25, 0.08 + 0.08, 0]} r={0.06} r2={0.08} h={0.16} m={MAT.terracotta} {...p} />
        </>
      );
    case 'pos':
      return (
        <>
          <Box p={[0, 0.03, 0.05]} s={[w * 0.8, 0.06, d * 0.6]} m={MAT.darkSteel} {...p} />
          <Box p={[0, 0.06 + h * 0.4, -0.02]} s={[w, h * 0.7, 0.03]} m={MAT.screen} {...p} />
        </>
      );
    case 'glass-washer':
    case 'fridge':
      return (
        <>
          <Box p={[0, h / 2, 0]} s={[w, h, d]} m={MAT.steel} {...p} />
          <Box p={[0, h * 0.75, d / 2 + 0.01]} s={[w * 0.6, 0.03, 0.02]} m={MAT.darkSteel} {...p} />
        </>
      );
    case 'sink':
      return (
        <>
          <Box p={[0, (h - 0.04) / 2, 0]} s={[w, h - 0.04, d]} m={MAT.white} {...p} />
          <Box p={[0, h - 0.02, 0]} s={[w, 0.04, d]} m={MAT.steel} {...p} />
          <Box p={[w * 0.15, h - 0.035, 0.02]} s={[w * 0.45, 0.02, d * 0.6]} m={MAT.darkSteel} {...p} />
          <Cyl p={[w * 0.15, h + 0.12, -d * 0.35]} r={0.015} h={0.24} m={MAT.steel} {...p} />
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
            <Box key={s} p={[s * (w / 2 - 0.02), h / 2, 0]} s={[0.04, h, d]} m={MAT.darkSteel} {...p} />
          ))}
          {[0.1, 0.5, 0.9, 1.3, 1.7].filter((y) => y < h).map((y) => (
            <Box key={y} p={[0, y, 0]} s={[w - 0.04, 0.025, d]} m={MAT.lightWood} {...p} />
          ))}
        </>
      );
    case 'tv':
      return (
        <>
          <Box p={[0, h / 2, 0]} s={[w, h, d]} m={MAT.screen} {...p} />
          <Box p={[0, h / 2, d / 2 + 0.002]} s={[w - 0.03, h - 0.03, 0.002]} m={{ color: '#3b4a57', roughness: 0.15, metalness: 0.3 }} {...p} />
        </>
      );
    case 'ac-unit':
      return (
        <>
          <Box p={[0, h / 2, 0]} s={[w, h, d]} m={MAT.white} {...p} />
          <Box p={[0, 0.04, d / 2 - 0.03]} s={[w * 0.85, 0.02, 0.06]} m={{ color: '#d8dbd8', roughness: 0.5 }} {...p} />
        </>
      );
    case 'cctv':
      return (
        <>
          <Box p={[0, h * 0.8, -d / 2 + 0.02]} s={[0.06, 0.06, 0.04]} m={MAT.white} {...p} />
          <mesh position={[0, h / 2, 0.02]} rotation={[Math.PI / 2 - 0.35, 0, 0]} castShadow>
            <cylinderGeometry args={[w / 2, w / 2, d * 0.8, 16]} />
            <meshStandardMaterial color="#f4f4f2" roughness={0.4} emissive={hl ? '#c2673f' : '#000'} emissiveIntensity={hl ? 0.35 : 0} />
          </mesh>
        </>
      );
    case 'bed':
      return (
        <>
          <Box p={[0, 0.15, 0]} s={[w, 0.3, d]} m={MAT.wood} {...p} />
          <Box p={[0, 0.4, 0.02]} s={[w - 0.06, 0.2, d - 0.08]} m={MAT.linen} {...p} />
          <Box p={[0, h / 2 + 0.1, -d / 2 + 0.04]} s={[w, h - 0.2, 0.08]} m={MAT.wood} {...p} />
          {[-1, 1].map((s) => (
            <Box key={s} p={[(s * w) / 4.4, 0.56, -d / 2 + 0.3]} s={[w * 0.38, 0.12, 0.35]} m={MAT.white} {...p} />
          ))}
        </>
      );
    case 'plant':
      return (
        <>
          <Cyl p={[0, h * 0.15, 0]} r={w * 0.32} r2={w * 0.25} h={h * 0.3} m={MAT.terracotta} {...p} />
          <Sphere p={[0, h * 0.62, 0]} r={w / 2} scale={[1, (h * 0.75) / w, 1]} m={MAT.leaf} {...p} />
        </>
      );
    case 'tree':
      return (
        <>
          <Cyl p={[0, h * 0.25, 0]} r={0.09} r2={0.13} h={h * 0.5} m={MAT.trunk} {...p} />
          <Sphere p={[0, h * 0.68, 0]} r={w / 2} scale={[1, 0.85, 1]} m={MAT.leaf} {...p} />
        </>
      );
    case 'rug':
      return (
        <>
          <Box p={[0, 0.005, 0]} s={[w, 0.01, d]} m={{ color: '#c98a5e', roughness: 1 }} {...p} />
          <Box p={[0, 0.011, 0]} s={[w * 0.8, 0.002, d * 0.7]} m={{ color: '#e8d3b5', roughness: 1 }} {...p} />
        </>
      );
    default:
      return <Box p={[0, h / 2, 0]} s={[w, h, d]} m={MAT.lightWood} {...p} />;
  }
}
