import { planFromLoop, rect } from '../test/fixtures';
import { useViewStore } from './viewStore';
import { held } from './walkInput';

describe('walking state', () => {
  beforeEach(() => useViewStore.getState().stopWalk());

  it('starts inside the room and ends when a camera view is asked for', () => {
    const plan = planFromLoop(rect(8, 6));
    useViewStore.getState().startWalk(plan);
    const { walking, walker } = useViewStore.getState();
    expect(walking).toBe(true);
    expect(walker!.x).toBeCloseTo(4, 0);
    expect(walker!.y).toBeCloseTo(3, 0);

    held.add('forward');
    useViewStore.getState().requestView('top');
    expect(useViewStore.getState().walking).toBe(false);
    expect(useViewStore.getState().walker).toBeNull();
    expect(held.size).toBe(0);
  });

  it('leaving the walk glides back to the overview', () => {
    useViewStore.getState().startWalk(planFromLoop(rect(8, 6)));
    useViewStore.getState().stopWalk();
    expect(useViewStore.getState().walking).toBe(false);
    expect(useViewStore.getState().view?.name).toBe('overview');
  });
});
