import { Environment, Lightformer, SoftShadows } from '@react-three/drei';
import type { SceneFrame } from './sceneBounds';

/** Slate backdrop that makes warm plaster and wood read clearly (as in pro planners). */
export const BACKDROP = '#8fa1ac';
const GROUND = '#71838d';

/**
 * Lighting rig: a warm low sun with soft contact-hardening shadows, a sky fill,
 * and an offline studio environment (no downloads) for soft reflections.
 */
export function Stage({ frame }: { frame: SceneFrame }) {
  const { radius, target } = frame;
  return (
    <>
      <color attach="background" args={[BACKDROP]} />
      <SoftShadows size={14} samples={8} focus={0.5} />
      <hemisphereLight args={['#fdf6ea', '#8d9aa2', 0.4]} />
      <directionalLight
        position={[target[0] - radius * 0.55, radius * 1.4, target[2] + radius * 0.8]}
        color="#fff1dc"
        intensity={2.6}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0003}
        shadow-normalBias={0.02}
        shadow-camera-left={-radius * 1.4}
        shadow-camera-right={radius * 1.4}
        shadow-camera-top={radius * 1.4}
        shadow-camera-bottom={-radius * 1.4}
        shadow-camera-far={radius * 6}
      />
      <Environment resolution={128} frames={1}>
        <Lightformer form="rect" intensity={1.3} color="#fff6ea" position={[0, 6, 0]} rotation-x={Math.PI / 2} scale={[12, 12, 1]} />
        <Lightformer form="rect" intensity={0.5} color="#dbe6ee" position={[-8, 3, 4]} rotation-y={Math.PI / 2} scale={[10, 4, 1]} />
        <Lightformer form="rect" intensity={0.4} color="#ffe2c4" position={[8, 3, -4]} rotation-y={-Math.PI / 2} scale={[10, 4, 1]} />
      </Environment>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[target[0], -0.012, target[2]]} receiveShadow>
        {/* Rings, not one big fan: giant triangles are drawn over everything near the ground in a low first-person view. */}
        <ringGeometry args={[0, Math.max(60, radius * 6), 64, 40]} />
        <meshStandardMaterial color={GROUND} roughness={1} />
      </mesh>
    </>
  );
}
