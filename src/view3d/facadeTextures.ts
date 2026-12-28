import { invalidate } from '@react-three/fiber';
import { MirroredRepeatWrapping, SRGBColorSpace, Texture, TextureLoader } from 'three';
import { useEffect, useState } from 'react';

/**
 * Photographs of the real building (stucco, the two kinds of window), cut from the owner's
 * pictures into public/textures/facade/. They are kept out of git, so every file is optional:
 * a missing one is simply never delivered and the facade is drawn from plain colours.
 */
export type FacadeTextureId = 'stucco' | 'window-big' | 'window-shutter';

const IDS: FacadeTextureId[] = ['stucco', 'window-big', 'window-shutter'];
const loaded = new Map<FacadeTextureId, Texture>();
const listeners = new Set<() => void>();
let started = false;

function start() {
  if (started || typeof document === 'undefined') return;
  started = true;
  const loader = new TextureLoader();
  for (const id of IDS) {
    loader.load(
      `${import.meta.env.BASE_URL}textures/facade/${id}.jpg`,
      (t) => {
        t.colorSpace = SRGBColorSpace;
        t.anisotropy = 8;
        if (id === 'stucco') t.wrapS = t.wrapT = MirroredRepeatWrapping;
        loaded.set(id, t);
        listeners.forEach((l) => l());
        invalidate();
      },
      undefined,
      () => undefined,
    );
  }
}

/** The facade photographs that exist and have arrived; re-renders as each one does. */
export function useFacadeTextures(): ReadonlyMap<FacadeTextureId, Texture> {
  const [, bump] = useState(0);
  useEffect(() => {
    start();
    const l = () => bump((n) => n + 1);
    listeners.add(l);
    return () => void listeners.delete(l);
  }, []);
  return loaded;
}
