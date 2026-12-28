import { useLayoutEffect, useMemo, useRef } from 'react';
import { invalidate } from '@react-three/fiber';
import { BoxGeometry, Object3D, type InstancedMesh, type Texture } from 'three';
import { buildFacade, type Part, type PartKind } from '../geometry/facade';
import { BAND_HEIGHT, footStrips, PLINTH_HEIGHT } from '../geometry/plinth';
import { usePlanStore } from '../store/planStore';
import { selectOnClick } from './selectOnClick';
import { upperLayout } from '../model/upperLayout';
import type { Plan } from '../model/types';
import { useFacadeTextures } from './facadeTextures';

const STUCCO_TILE = 1.5;

const LOOK: Record<Exclude<PartKind, 'stucco'>, { color: string; roughness: number; metalness?: number }> = {
  iron: { color: '#1e242b', roughness: 0.55, metalness: 0.4 },
  frame: { color: '#efefef', roughness: 0.5 },
  cream: { color: '#dfd49b', roughness: 0.7 },
  coping: { color: '#4a5058', roughness: 0.6 },
  slab: { color: '#8b8d90', roughness: 0.9 },
};

/** A box whose texture coordinates run in metres, so the stucco grain keeps its real size on every face. */
function stuccoGeometry(w: number, h: number, d: number): BoxGeometry {
  const g = new BoxGeometry(w, h, d);
  const uv = g.attributes.uv!;
  const faces: [number, number][] = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  faces.forEach(([fw, fh], face) => {
    for (let v = 0; v < 4; v++) {
      const i = face * 4 + v;
      uv.setXY(i, (uv.getX(i) * fw) / STUCCO_TILE, (uv.getY(i) * fh) / STUCCO_TILE);
    }
  });
  return g;
}

function Boxes({ parts, kind }: { parts: Part[]; kind: Exclude<PartKind, 'stucco'> }) {
  const ref = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const o = new Object3D();
    parts.forEach((p, i) => {
      o.position.set(p.x, p.y, p.z);
      o.scale.set(p.w, p.h, p.d);
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
    invalidate();
  }, [parts]);
  if (!parts.length) return null;
  const look = LOOK[kind];
  return (
    <instancedMesh key={parts.length} ref={ref} args={[undefined, undefined, parts.length]} castShadow>
      <boxGeometry args={[1, 1, 1]} />
      <meshStandardMaterial color={look.color} roughness={look.roughness} metalness={look.metalness ?? 0} />
    </instancedMesh>
  );
}

function StuccoBox({ part, color, map }: { part: Part; color: string; map: Texture | null }) {
  const geometry = useMemo(() => stuccoGeometry(part.w, part.h, part.d), [part.w, part.h, part.d]);
  return (
    <mesh geometry={geometry} position={[part.x, part.y, part.z]} castShadow receiveShadow>
      <meshStandardMaterial key={map ? 'photo' : 'flat'} color={map ? '#ffffff' : color} map={map} roughness={0.95} />
    </mesh>
  );
}

/** The foot of the left walls: weathered terracotta band with a dark painted plinth under it. */
function FootBand({ plan }: { plan: Plan }) {
  const strips = useMemo(() => footStrips(plan), [plan.nodes, plan.walls, plan.openings]);
  return (
    <>
      {strips.map((s, i) => {
        const angle = -Math.atan2(s.dir.y, s.dir.x);
        // Local +z of the rotated group points to world (-dir.y, dir.x): which side is outwards?
        const side = s.out.x * -s.dir.y + s.out.y * s.dir.x > 0 ? 1 : -1;
        const reach = s.thickness / 2;
        return (
          <group key={i} position={[s.center.x, 0, s.center.y]} rotation={[0, angle, 0]}>
            <mesh position={[0, BAND_HEIGHT / 2, side * (reach + 0.02)]} castShadow>
              <boxGeometry args={[s.length, BAND_HEIGHT, 0.04]} />
              <meshStandardMaterial color="#9a5242" roughness={0.98} />
            </mesh>
            <mesh position={[0, PLINTH_HEIGHT / 2, side * (reach + 0.035)]} castShadow>
              <boxGeometry args={[s.length, PLINTH_HEIGHT, 0.07]} />
              <meshStandardMaterial color="#26292d" roughness={0.7} />
            </mesh>
          </group>
        );
      })}
    </>
  );
}

/**
 * The residential floors standing on the ground-floor building, in the look of the real one:
 * stucco, window recesses with sliding frames behind iron bars (or a shutter under a grille in
 * the middle bay), a slotted parapet. Photographs of the real stucco and windows are used when
 * public/textures/facade holds them.
 */
export function UpperFloors3D({ plan }: { plan: Plan }) {
  const textures = useFacadeTextures();
  const selected = usePlanStore((s) => (s.selection?.kind === 'facade' ? s.selection.id : null));
  const select = usePlanStore((s) => s.select);
  const upper = plan.settings.upper;
  const layout = upperLayout(plan);
  const facade = useMemo(
    () =>
      upper && layout
        ? buildFacade({ width: layout.width, depth: layout.depth, floors: upper.floors, floorHeight: upper.floorHeight, step: upper.protrusion, overhang: upper.overhang, topSpace: upper.topSpace, windows: upper.windows })
        : null,
    [upper, layout?.width, layout?.depth],
  );
  if (!upper || !layout || !facade) return null;
  const photo = textures.has('window-big') && textures.has('window-shutter') && textures.has('window-side') && textures.has('window-stair');
  const stucco = textures.get('stucco') ?? null;
  const by = (kind: Exclude<PartKind, 'stucco'>) => facade.parts.filter((p) => p.kind === kind && !(photo && p.detail));
  return (
    <>
    {upper.foot && <FootBand plan={plan} />}
    <group position={[layout.origin.x, layout.baseY, layout.origin.y]} rotation={[0, layout.rotY, 0]}>
      {facade.parts.filter((p) => p.kind === 'stucco').map((p, i) => (
        <StuccoBox key={i} part={p} color={upper.color} map={stucco} />
      ))}
      {(['iron', 'frame', 'cream', 'coping', 'slab'] as const).map((kind) => (
        <Boxes key={kind} kind={kind} parts={by(kind)} />
      ))}
      {facade.panels.map((p, i) => {
        const map = textures.get(`window-${p.kind}`);
        const on = selected === p.kind;
        return (
          <mesh key={i} position={[p.x, p.y, p.z]} rotation={[0, p.rotY, 0]} onClick={selectOnClick(() => select({ kind: 'facade', id: p.kind }))}>
            <planeGeometry args={[p.w, p.h]} />
            <meshStandardMaterial
              key={map ? 'photo' : 'flat'}
              map={map ?? null}
              color={map ? '#ffffff' : p.kind === 'big' ? '#86b4de' : p.kind === 'stair' ? '#2f3a4c' : '#dfd49b'}
              roughness={p.kind === 'big' ? 0.2 : 0.7}
              metalness={p.kind === 'big' && !map ? 0.7 : 0.05}
              emissive={on ? '#e86f3a' : '#000000'}
              emissiveIntensity={on ? 0.45 : 0}
            />
          </mesh>
        );
      })}
    </group>
    </>
  );
}
