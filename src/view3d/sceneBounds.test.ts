import { planFromLoop, rect } from '../test/fixtures';
import { frameScene } from './sceneBounds';

describe('frameScene', () => {
  it('targets the plan centre and looks from above and in front', () => {
    const frame = frameScene(planFromLoop(rect(10, 6)));
    expect(frame.target[0]).toBeCloseTo(5);
    expect(frame.target[2]).toBeCloseTo(3);
    expect(frame.camera[1]).toBeGreaterThan(3);
    expect(frame.camera[2]).toBeGreaterThan(6);
  });
});
