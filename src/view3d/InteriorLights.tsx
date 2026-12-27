import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import type { PointLight } from 'three';
import { isLight } from '../model/ceiling';
import type { Item } from '../model/types';

/** Real lights shared by every lamp: more than this would slow the shaders of the whole scene. */
export const POOL = 10;
const WARM = '#ffd9a3';

/** Where a lamp's glow sits in world space (the bulb of a pendant hangs below its cord). */
export function lampPosition(item: Item): [number, number, number] {
  const y = item.type === 'pendant-lamp' ? item.elevation + item.height * 0.2 : item.type === 'wall-sconce' ? item.elevation + 0.15 : item.elevation;
  return [item.x, y, item.y];
}

/**
 * Warm light from the lamps nearest to the camera: a fixed pool of point lights that
 * jumps from lamp to lamp as the view moves, so the cost never grows with the lamp count.
 */
export function InteriorLights({ items }: { items: readonly Item[] }) {
  const lamps = useMemo(() => items.filter(isLight).map((i) => lampPosition(i)), [items]);
  const refs = useRef<(PointLight | null)[]>([]);
  useFrame(({ camera }) => {
    const c = camera.position;
    const sorted = [...lamps].sort((a, b) => (a[0] - c.x) ** 2 + (a[1] - c.y) ** 2 + (a[2] - c.z) ** 2 - ((b[0] - c.x) ** 2 + (b[1] - c.y) ** 2 + (b[2] - c.z) ** 2));
    refs.current.forEach((light, i) => {
      if (!light) return;
      const lamp = sorted[i];
      if (lamp) light.position.set(...lamp);
      light.intensity = lamp ? 7 : 0;
    });
  });
  if (!lamps.length) return null;
  return (
    <>
      {Array.from({ length: POOL }, (_, i) => (
        <pointLight key={i} ref={(l) => (refs.current[i] = l)} color={WARM} intensity={0} distance={7} decay={2} />
      ))}
    </>
  );
}
