import { emptyPlan } from './defaults';
import { addItem, createItem } from './items';
import { parsePlan, serializePlan } from './serialize';
import { MAX_STEPS, setRiser, setStepCount, setTread, stepCount, stepSize } from './stairs';

const withStairs = () => addItem(emptyPlan(), { ...createItem('stairs', { x: 2, y: 3 }, 's'), width: 1, depth: 2.8, height: 3 });

describe('stairs steps', () => {
  it('works out a step count from the height until one is set', () => {
    const item = withStairs().items.s!;
    expect(item.steps).toBeUndefined();
    expect(stepCount(item)).toBe(17); // 3 m / 17.5 cm
    expect(stepSize(item).riser).toBeCloseTo(3 / 17);
  });

  it('adds and removes steps, growing the staircase by whole steps', () => {
    const plan = withStairs();
    const before = stepSize(plan.items.s!);
    const more = setStepCount(plan, 's', 20).items.s!;
    expect(more.steps).toBe(20);
    expect(more.height).toBeCloseTo(before.riser * 20);
    expect(more.depth).toBeCloseTo(before.tread * 20);
    const same = stepSize(more);
    expect(same.riser).toBeCloseTo(before.riser);
    expect(same.tread).toBeCloseTo(before.tread);
    expect(setStepCount(plan, 's', 10).items.s!.steps).toBe(10);
  });

  it('keeps the count between 2 and the maximum', () => {
    const plan = withStairs();
    expect(setStepCount(plan, 's', 1).items.s!.steps).toBe(2);
    expect(setStepCount(plan, 's', 999).items.s!.steps).toBe(MAX_STEPS);
  });

  it('sets the height and depth of every step, and the totals follow', () => {
    let plan = setStepCount(withStairs(), 's', 10);
    plan = setRiser(plan, 's', 0.2);
    plan = setTread(plan, 's', 0.3);
    const item = plan.items.s!;
    expect(item.steps).toBe(10);
    expect(item.height).toBeCloseTo(2);
    expect(item.depth).toBeCloseTo(3);
  });

  it('changing the total height keeps the steps and changes their height', () => {
    const plan = setStepCount(withStairs(), 's', 10);
    const raised = { ...plan, items: { s: { ...plan.items.s!, height: 2.5 } } };
    expect(stepSize(raised.items.s!).riser).toBeCloseTo(0.25);
  });

  it('is saved in the file and ignored when invalid', () => {
    const plan = setStepCount(withStairs(), 's', 12);
    expect(parsePlan(serializePlan(plan)).items.s!.steps).toBe(12);
    const file = JSON.parse(serializePlan(plan));
    file.plan.items.s.steps = 2.5;
    expect(parsePlan(JSON.stringify(file)).items.s!.steps).toBeUndefined();
  });
});
