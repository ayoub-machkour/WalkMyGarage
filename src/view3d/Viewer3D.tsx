import { OrbitControls } from '@react-three/drei';
import { Canvas } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import { derivePlanGeometry } from '../geometry/derive';
import { updateSettings } from '../model/settings';
import { usePlanStore } from '../store/planStore';
import { registerSnapshotSource } from '../ui/snapshot';
import { palette } from '../ui/theme';
import { CameraRig } from './CameraRig';
import { Cornice3D } from './Cornice3D';
import { Floors3D } from './Floors3D';
import { Items3D } from './Items3D';
import { Openings3D } from './Openings3D';
import { Roof3D } from './Roof3D';
import { frameScene } from './sceneBounds';
import { Walls3D } from './Walls3D';

function Lights({ radius, target }: { radius: number; target: [number, number, number] }) {
  return (
    <>
      <hemisphereLight args={['#fffaf2', '#cbbda6', 1.35]} />
      <directionalLight
        position={[target[0] - radius * 0.6, radius * 1.6, target[2] + radius * 0.9]}
        intensity={2.1}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004}
        shadow-camera-left={-radius * 1.5}
        shadow-camera-right={radius * 1.5}
        shadow-camera-top={radius * 1.5}
        shadow-camera-bottom={-radius * 1.5}
        shadow-camera-far={radius * 6}
      />
    </>
  );
}

/** Live 3D model of the plan; rebuilt from the same derived geometry as the 2D view. */
export function Viewer3D() {
  const plan = usePlanStore((s) => s.plan);
  const selection = usePlanStore((s) => s.selection);
  const select = usePlanStore((s) => s.select);
  const apply = usePlanStore((s) => s.apply);
  const geometry = useMemo(() => derivePlanGeometry(plan), [plan]);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Lighting and ground follow the plan's extent; the camera is framed by CameraRig.
  const frame = useMemo(() => frameScene(plan), [plan]);

  useEffect(() => {
    registerSnapshotSource('3d', async () => canvasRef.current?.toDataURL('image/png') ?? '');
    return () => registerSnapshotSource('3d', null);
  }, []);

  return (
    <div className="viewer3d">
      <Canvas
        ref={canvasRef}
        shadows
        flat
        dpr={[1, 2]}
        gl={{ preserveDrawingBuffer: true, antialias: true }}
        camera={{ position: frame.camera, fov: 40, near: 0.1, far: 500 }}
        onPointerMissed={() => select(null)}
      >
        <color attach="background" args={['#f6f2ec']} />
        <Lights radius={frame.radius} target={frame.target} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[frame.target[0], -0.01, frame.target[2]]} receiveShadow>
          <planeGeometry args={[400, 400]} />
          <meshStandardMaterial color={palette.ground} roughness={1} />
        </mesh>
        <Floors3D rooms={geometry.rooms} selectedKey={selection?.kind === 'room' ? selection.id : null} />
        <Walls3D plan={plan} geometry={geometry} selectedWall={selection?.kind === 'wall' ? selection.id : null} onSelect={(id) => select({ kind: 'wall', id })} />
        <Openings3D plan={plan} selected={selection?.kind === 'opening' ? selection.id : null} />
        <Items3D items={Object.values(plan.items)} selected={selection?.kind === 'item' ? selection.id : null} onSelect={(id) => select({ kind: 'item', id })} />
        <Cornice3D plan={plan} />
        <Roof3D plan={plan} />
        <OrbitControls makeDefault enableDamping maxPolarAngle={Math.PI / 2 - 0.02} />
        <CameraRig />
      </Canvas>
      <div className="viewer-overlay">
        <button
          className={plan.settings.showRoof ? 'on' : ''}
          onClick={() => apply((p) => updateSettings(p, { showRoof: !p.settings.showRoof }))}
        >
          Roof
        </button>
      </div>
    </div>
  );
}
