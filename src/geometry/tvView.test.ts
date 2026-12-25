import { addItem, createItem } from '../model/items';
import { addOpening } from '../model/openings';
import { wallEnds } from '../model/queries';
import { setWallSurface } from '../model/surfaces';
import type { Plan, Vec2 } from '../model/types';
import { planFromLoop, rect } from '../test/fixtures';
import { tvCoverage } from './tvView';

/** A 10 x 8 m café, façade along y = 8. Rotation 0 faces +y (towards the façade). */
const cafe = () => planFromLoop(rect(10, 8));

const withTv = (plan: Plan, at: Vec2, rotation = 0) => addItem(plan, { ...createItem('tv', at, 'tv'), rotation });
const withChair = (plan: Plan, id: string, at: Vec2) => addItem(plan, createItem('chair', at, id));
const watching = (plan: Plan) => Object.fromEntries(tvCoverage(plan).seats.map((s) => [s.id, s.screen]));

const facadeWall = (plan: Plan) =>
  Object.values(plan.walls).find((w) => {
    const { a, b } = wallEnds(plan, w);
    return a.y === 8 && b.y === 8;
  })!;

describe('TV viewing', () => {
  it('sees a screen from in front, within range, but not from the side or right under it', () => {
    let plan = withTv(cafe(), { x: 5, y: 0.2 });
    plan = withChair(plan, 'front', { x: 5, y: 4 });
    plan = withChair(plan, 'under', { x: 5, y: 0.8 });
    plan = withChair(plan, 'side', { x: 0.6, y: 0.6 });
    expect(watching(plan)).toEqual({ front: 'tv', under: null, side: null });
  });

  it('is blocked by a wall, but sees through an open shutter or clear glass', () => {
    let plan = withTv(cafe(), { x: 5, y: 3 });
    plan = withChair(plan, 'patio', { x: 5, y: 9 });
    expect(watching(plan).patio).toBeNull();

    const wall = facadeWall(plan);
    const { a } = wallEnds(plan, wall);
    expect(watching(addOpening(plan, wall.id, 'shutter', Math.abs(5 - a.x))).patio).toBe('tv');
    expect(watching(setWallSurface(plan, wall.id, { material: 'glass', color: null })).patio).toBe('tv');
  });

  it('serves the four patio tables from a screen on the outside of the façade', () => {
    let plan = withTv(cafe(), { x: 5, y: 8.2 });
    plan = withChair(plan, 'inside', { x: 5, y: 4 });
    [1.5, 4, 6, 8.5].forEach((x, i) => (plan = withChair(plan, `patio${i}`, { x, y: 10.5 })));
    const seen = watching(plan);
    expect(seen.inside).toBeNull();
    expect([0, 1, 2, 3].map((i) => seen[`patio${i}`])).toEqual(['tv', 'tv', 'tv', 'tv']);
  });
});
