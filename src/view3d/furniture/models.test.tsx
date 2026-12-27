import { isValidElement, type ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import { CATALOG } from '../../catalog/catalog';
import { createItem } from '../../model/items';
import { LIMITS } from '../../model/limits';
import { itemModel } from './models';
import { CofferedCeiling } from './lighting';
import { PersonModel } from './people';
import { Arc, BarX, Box, Cyl, RBox, Sphere } from './primitives';

/** Each primitive component draws exactly one mesh. */
const PRIMITIVES = new Set<unknown>([Arc, BarX, Box, Cyl, RBox, Sphere]);

/** Components that use hooks cannot be expanded here; their mesh counts are fixed by design (a person is about 30, a ceiling at most ~100 beams plus 2 instanced batches). */
const OPAQUE = new Map<unknown, number>([[PersonModel, 40], [CofferedCeiling, 120]]);

/** Count meshes in a model tree by expanding plain function components, without WebGL. */
function countMeshes(node: ReactNode): number {
  if (Array.isArray(node)) return node.reduce<number>((sum, child) => sum + countMeshes(child as ReactNode), 0);
  if (!isValidElement(node)) return 0;
  const props = node.props as { children?: ReactNode };
  if (PRIMITIVES.has(node.type) || node.type === 'mesh') return 1;
  if (OPAQUE.has(node.type)) return OPAQUE.get(node.type)!;
  if (typeof node.type === 'function') return countMeshes((node.type as (p: unknown) => ReactNode)(props));
  return countMeshes(props.children);
}

describe('furniture models', () => {
  it('stay under a fixed mesh budget even at the largest size a file may hold', () => {
    const max = LIMITS.itemSize;
    for (const entry of CATALOG) {
      const item = { ...createItem(entry.type, { x: 0, y: 0 }), width: max, depth: max, height: max };
      const meshes = countMeshes(itemModel(item, false));
      expect(meshes, entry.type).toBeGreaterThan(0);
      expect(meshes, entry.type).toBeLessThanOrEqual(600);
    }
  });

  it('draws a normal-size café counter with its fluted front', () => {
    const counter = createItem('cafe-counter', { x: 0, y: 0 });
    expect(countMeshes(itemModel(counter, false))).toBeGreaterThan(40);
  });
});
