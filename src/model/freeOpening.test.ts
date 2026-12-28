import { describe, expect, it } from 'vitest';
import { emptyPlan } from './defaults';
import { addOpeningWithWall, stubLength } from './freeOpening';
import { wallEnds } from './queries';

describe('openings without a wall', () => {
  it.each(['door', 'window', 'shutter'] as const)('a %s brings a centred wall of its own', (kind) => {
    const { plan, openingId, wallId } = addOpeningWithWall(emptyPlan(), kind, { x: 4, y: 3 });
    expect(openingId).not.toBeNull();
    expect(Object.keys(plan.walls)).toHaveLength(1);
    const { a, b } = wallEnds(plan, plan.walls[wallId!]!);
    expect(b.x - a.x).toBeCloseTo(stubLength(kind), 6);
    expect((a.x + b.x) / 2).toBeCloseTo(4, 6);
    expect(a.y).toBeCloseTo(3, 6);
    const opening = plan.openings[openingId!]!;
    expect(opening.wallId).toBe(wallId);
    expect(opening.offset).toBeCloseTo(stubLength(kind) / 2, 6);
  });
});
