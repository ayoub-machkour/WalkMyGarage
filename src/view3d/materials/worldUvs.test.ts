import { worldUvs } from './worldUvs';

describe('worldUvs', () => {
  it('maps floors by x/z and walls by their plane, in metres', () => {
    const floor = [0, 0, 0, 2, 0, 0, 2, 0, 3];
    expect([...worldUvs(floor)]).toEqual([0, 0, 2, 0, 2, 3]);
    const wallFacingZ = [0, 0, 5, 4, 0, 5, 4, 3, 5];
    expect([...worldUvs(wallFacingZ)]).toEqual([0, 0, 4, 0, 4, 3]);
    const wallFacingX = [1, 0, 0, 1, 0, 2, 1, 3, 2];
    expect([...worldUvs(wallFacingX)]).toEqual([0, 0, 2, 0, 2, 3]);
  });
});
