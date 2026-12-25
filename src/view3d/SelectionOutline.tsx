import { useEffect, useMemo } from 'react';
import { BoxGeometry, EdgesGeometry } from 'three';
import { palette } from '../ui/theme';

/** Accent-coloured edges of a box standing on y = `base`, drawn around a selected element. */
export function SelectionOutline({ width, height, depth, base = 0 }: { width: number; height: number; depth: number; base?: number }) {
  const edges = useMemo(() => new EdgesGeometry(new BoxGeometry(width, height, depth)), [width, height, depth]);
  useEffect(() => () => edges.dispose(), [edges]);
  return (
    <lineSegments geometry={edges} position={[0, base + height / 2, 0]}>
      <lineBasicMaterial color={palette.accent} />
    </lineSegments>
  );
}
