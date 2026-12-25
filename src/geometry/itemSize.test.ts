import { createItem } from '../model/items';
import { itemSizeLines } from './itemSize';

describe('object size lines', () => {
  it('measures the width and the depth, pointing away from the object', () => {
    const item = { ...createItem('table-square', { x: 5, y: 5 }, 't'), width: 2, depth: 1 };
    const [width, depth] = itemSizeLines(item);
    expect(width).toMatchObject({ side: 'width', value: 2 });
    expect(depth).toMatchObject({ side: 'depth', value: 1 });
    expect(width!.outward.y).toBeLessThan(-0.99); // back edge, up the plan
    expect(depth!.outward.x).toBeGreaterThan(0.99); // right edge
  });

  it('turns with the object', () => {
    const item = { ...createItem('table-square', { x: 0, y: 0 }, 't'), width: 2, depth: 1, rotation: Math.PI / 2 };
    const [width] = itemSizeLines(item);
    expect(width!.value).toBeCloseTo(2);
    expect(width!.outward.x).toBeGreaterThan(0.99);
  });
});
