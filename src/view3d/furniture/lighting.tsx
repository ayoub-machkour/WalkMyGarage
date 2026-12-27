import { invalidate } from '@react-three/fiber';
import { useLayoutEffect, useMemo, useRef } from 'react';
import { Object3D, type InstancedMesh } from 'three';
import { cofferCells } from '../../model/ceiling';
import type { Item } from '../../model/types';
import { palette } from '../../ui/theme';
import { Box, Cyl, MAT } from './primitives';

const WARM = '#ffe7bd';
const BEAM = 0.12;
/** How far a coffer is recessed above the beams' lower edge. */
const RECESS = 0.1;

/** Surface-mounted recessed spot: a white ring with a warm lit lens. */
export function Downlight({ hl }: { hl: boolean }) {
  return (
    <>
      <Cyl p={[0, 0.015, 0]} r={0.075} h={0.03} m={MAT.white} hl={hl} seg={24} />
      <Cyl p={[0, -0.001, 0]} r={0.058} h={0.006} m={{ color: '#fff7e6', emissive: WARM, emissiveIntensity: 2.2 }} hl={hl} seg={24} />
    </>
  );
}

/** Brass wall light washing the wall up and down. Front is +z (away from the wall). */
export function WallSconce({ hl }: { hl: boolean }) {
  return (
    <>
      <Box p={[0, 0.15, -0.04]} s={[0.1, 0.26, 0.012]} m={MAT.brass} hl={hl} />
      <Box p={[0, 0.15, -0.005]} s={[0.07, 0.2, 0.06]} m={MAT.brass} hl={hl} />
      <Box p={[0, 0.265, -0.005]} s={[0.07, 0.02, 0.06]} m={{ color: '#fff7e6', emissive: WARM, emissiveIntensity: 2.4 }} hl={hl} />
      <Box p={[0, 0.035, -0.005]} s={[0.07, 0.02, 0.06]} m={{ color: '#fff7e6', emissive: WARM, emissiveIntensity: 2.4 }} hl={hl} />
    </>
  );
}

/**
 * Modern coffered ceiling seen from below: a grid of beams, each coffer recessed and lit
 * by a warm panel with LED strips along its edge. Local y runs from the underside (0) up.
 */
export function CofferedCeiling({ item, hl }: { item: Item; hl: boolean }) {
  const { width: w, depth: d, height: h } = item;
  const nx = cofferCells(w);
  const nz = cofferCells(d);
  const cw = w / nx;
  const cd = d / nz;
  const panels = useRef<InstancedMesh>(null);
  const strips = useRef<InstancedMesh>(null);

  const layout = useMemo(() => {
    const panelAt: { p: [number, number, number]; s: [number, number, number] }[] = [];
    const stripAt: typeof panelAt = [];
    const y = h - RECESS;
    for (let i = 0; i < nx; i++) {
      for (let j = 0; j < nz; j++) {
        const cx = -w / 2 + (i + 0.5) * cw;
        const cz = -d / 2 + (j + 0.5) * cd;
        const iw = cw - BEAM;
        const id = cd - BEAM;
        panelAt.push({ p: [cx, y, cz], s: [iw - 0.06, 0.01, id - 0.06] });
        // LED strips along the four inner edges, just below the recess.
        stripAt.push({ p: [cx, y - 0.012, cz - id / 2 + 0.015], s: [iw, 0.012, 0.025] });
        stripAt.push({ p: [cx, y - 0.012, cz + id / 2 - 0.015], s: [iw, 0.012, 0.025] });
        stripAt.push({ p: [cx - iw / 2 + 0.015, y - 0.012, cz], s: [0.025, 0.012, id] });
        stripAt.push({ p: [cx + iw / 2 - 0.015, y - 0.012, cz], s: [0.025, 0.012, id] });
      }
    }
    return { panelAt, stripAt };
  }, [nx, nz, w, d, h, cw, cd]);

  useLayoutEffect(() => {
    const o = new Object3D();
    const fill = (mesh: InstancedMesh | null, list: typeof layout.panelAt) => {
      if (!mesh) return;
      list.forEach((e, i) => {
        o.position.set(...e.p);
        o.scale.set(...e.s);
        o.updateMatrix();
        mesh.setMatrixAt(i, o.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
    };
    fill(panels.current, layout.panelAt);
    fill(strips.current, layout.stripAt);
    invalidate();
  }, [layout]);

  const beamH = h - 0.03;
  return (
    <group>
      <Box p={[0, h - 0.015, 0]} s={[w, 0.03, d]} m={MAT.plaster} hl={hl} />
      {Array.from({ length: nz + 1 }, (_, j) => (
        <Box key={`z${j}`} p={[0, beamH / 2, -d / 2 + j * cd]} s={[w, beamH, BEAM]} m={MAT.plaster} hl={hl} />
      ))}
      {Array.from({ length: nx + 1 }, (_, i) => (
        <Box key={`x${i}`} p={[-w / 2 + i * cw, beamH / 2, 0]} s={[BEAM, beamH, d]} m={MAT.plaster} hl={hl} />
      ))}
      <instancedMesh key={`p${layout.panelAt.length}`} ref={panels} args={[undefined, undefined, layout.panelAt.length]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#fff6e4" emissive={WARM} emissiveIntensity={2.4} roughness={0.9} />
      </instancedMesh>
      <instancedMesh key={`s${layout.stripAt.length}`} ref={strips} args={[undefined, undefined, layout.stripAt.length]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#fff2d6" emissive="#ffd890" emissiveIntensity={3.4} roughness={0.5} />
      </instancedMesh>
      {hl && (
        <mesh position={[0, h / 2, 0]}>
          <boxGeometry args={[w + 0.02, h + 0.02, d + 0.02]} />
          <meshBasicMaterial color={palette.accent} transparent opacity={0.18} depthWrite={false} />
        </mesh>
      )}
    </group>
  );
}
