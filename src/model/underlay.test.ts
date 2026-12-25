import { emptyPlan } from './defaults';
import { calibrateUnderlay, setUnderlay } from './underlay';

describe('calibrateUnderlay', () => {
  const plan = setUnderlay(emptyPlan(), {
    src: 'data:,', opacity: 0.5, x: 0, y: 0, scale: 0.01, widthPx: 1000, heightPx: 800, visible: true,
  });

  it('scales the image so the measured segment matches the real distance', () => {
    const next = calibrateUnderlay(plan, { x: 1, y: 1 }, { x: 3, y: 1 }, 4);
    expect(next.underlay!.scale).toBeCloseTo(0.02);
    // p1 stays on the same image pixel: (1 - x) / scale is unchanged.
    expect((1 - next.underlay!.x) / next.underlay!.scale).toBeCloseTo(100);
  });

  it('ignores degenerate input', () => {
    expect(calibrateUnderlay(plan, { x: 1, y: 1 }, { x: 1, y: 1 }, 4)).toBe(plan);
    expect(calibrateUnderlay(emptyPlan(), { x: 0, y: 0 }, { x: 1, y: 0 }, 2).underlay).toBeNull();
  });
});
