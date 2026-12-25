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

describe('tour state', () => {
  beforeEach(() => useViewStore.getState().requestView('overview'));

  it('plays from the start, pauses, and replays from the end', () => {
    const store = useViewStore.getState;
    store().startTour();
    expect(store().touring).toBe(true);
    expect(store().tour).toMatchObject({ playing: true, time: 0 });

    store().toggleTourPlay();
    expect(store().tour.playing).toBe(false);

    // Finished: pressing play again starts over.
    store().reportTour({ duration: 30, time: 30, playing: false });
    const seek = store().tour.seek;
    store().toggleTourPlay();
    expect(store().tour).toMatchObject({ playing: true, time: 0 });
    expect(store().tour.seek).toBe(seek + 1);
  });

  it('is left by walking or by asking for a camera view', () => {
    const store = useViewStore.getState;
    store().startTour();
    store().startWalk(planFromLoop(rect(8, 6)));
    expect(store()).toMatchObject({ touring: false, walking: true });
    store().startTour();
    expect(store()).toMatchObject({ touring: true, walking: false });
    store().requestView('top');
    expect(store().touring).toBe(false);
  });
});
