import { describe, expect, it } from 'vitest';
import { depthSeparation } from './depthSeparation';

describe('depthSeparation', () => {
  it('is stable for an id and never more than a few millimetres', () => {
    const a = depthSeparation('item-1');
    expect(depthSeparation('item-1')).toEqual(a);
    for (const id of ['a', 'b', 'i_k3j2h', 'table-77', 'chair-x']) {
      const s = depthSeparation(id);
      expect(s.lift).toBeLessThan(0.004);
      expect(s.scale - 1).toBeLessThan(0.004);
    }
  });

  it('separates most pairs of ids, so overlapping faces do not share a depth', () => {
    const ids = Array.from({ length: 40 }, (_, i) => `i_${i * 7919}`);
    const distinct = new Set(ids.map((id) => depthSeparation(id).lift));
    expect(distinct.size).toBeGreaterThanOrEqual(6);
  });
});
