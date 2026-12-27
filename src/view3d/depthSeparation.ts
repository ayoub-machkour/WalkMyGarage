import type { Id } from '../model/types';

const BUCKETS = 8;
const STEP = 0.0004;

/**
 * Two objects that overlap often share a face at the exact same depth (equal tops, a duplicate
 * on top of its twin), and the graphics card then flickers between them. Each object gets a
 * tiny, fixed lift and scale taken from its id, so overlapping faces sit a fraction of a
 * millimetre apart and one always wins. The change is invisible: at most 3 mm.
 */
export function depthSeparation(id: Id): { lift: number; scale: number } {
  let hash = 0;
  for (let i = 0; i < id.length; i += 1) hash = (hash * 31 + id.charCodeAt(i)) >>> 0;
  const bucket = hash % BUCKETS;
  return { lift: bucket * STEP, scale: 1 + bucket * STEP };
}
