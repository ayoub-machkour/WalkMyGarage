import { planFromLoop, rect } from '../test/fixtures';
import { frameScene } from './sceneBounds';

describe('frameScene', () => {
  const plan = planFromLoop(rect(10, 6));

  it('targets the plan centre and looks from above and in front', () => {
    const frame = frameScene(plan);
    expect(frame.target[0]).toBeCloseTo(5);
    expect(frame.target[2]).toBeCloseTo(3);
    expect(frame.camera[1]).toBeGreaterThan(3);
    expect(frame.camera[2]).toBeGreaterThan(6);
  });

  it('backs off for narrow panes so the whole plan stays visible', () => {
    const wide = frameScene(plan, 2);
    const narrow = frameScene(plan, 0.6);
    const dist = (f: ReturnType<typeof frameScene>) => Math.hypot(...f.camera.map((c, i) => c - f.target[i]!));
    expect(dist(narrow)).toBeGreaterThan(dist(wide));
  });
});
