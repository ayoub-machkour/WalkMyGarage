import { createItem } from '../model/items';
import { rotationHandle, rotationTowards } from './itemHandles';

describe('item rotation handle', () => {
  const item = createItem('table-long', { x: 2, y: 2 });

  it('sits above an unrotated item and follows rotation', () => {
    const h = rotationHandle(item, 100);
    expect(h.x).toBeCloseTo(2);
    expect(h.y).toBeLessThan(2);
    const turned = rotationHandle({ ...item, rotation: Math.PI / 2 }, 100);
    expect(turned.x).toBeGreaterThan(2);
    expect(turned.y).toBeCloseTo(2);
  });

  it('maps a dragged handle back to a rotation, with snapping', () => {
    expect(rotationTowards(item, { x: 3, y: 2 })).toBeCloseTo(Math.PI / 2);
    expect(rotationTowards(item, { x: 3, y: 1.9 }, Math.PI / 12)).toBeCloseTo(Math.PI / 2);
    expect(rotationTowards(item, { x: 1, y: 2 })).toBeCloseTo((3 * Math.PI) / 2);
  });
});
