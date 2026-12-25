import { addItem, createItem } from '../model/items';
import { planFromLoop, rect } from '../test/fixtures';
import { EYE_HEIGHT, selectionFocus, viewPose } from './cameraViews';

/** 9 x 25 m hall like the garage, façade along y = 25 (world +z). */
const hall = () => addItem(planFromLoop(rect(9, 25)), createItem('table-square', { x: 2, y: 5 }, 't1'));

describe('camera views', () => {
  it('stands inside the hall at eye level, looking away from the façade', () => {
    const pose = viewPose(hall(), 'inside', 1.5);
    expect(pose.camera[1]).toBe(EYE_HEIGHT);
    expect(pose.camera[0]).toBeCloseTo(4.5);
    expect(pose.camera[2]).toBeGreaterThan(20);
    expect(pose.camera[2]).toBeLessThan(25);
    expect(pose.target[2]).toBeLessThan(pose.camera[2]);
    expect(pose.fov).toBeGreaterThan(50);
  });

  it('looks straight down from above for the top view, far enough to see everything', () => {
    const pose = viewPose(hall(), 'top', 1);
    expect(pose.camera[0]).toBeCloseTo(pose.target[0]);
    expect(pose.camera[2]).toBeCloseTo(pose.target[2], 1);
    const halfView = Math.tan((pose.fov * Math.PI) / 360) * (pose.camera[1] - pose.target[1]);
    expect(halfView).toBeGreaterThan(12.5);
  });

  it('faces the façade from the front', () => {
    const pose = viewPose(hall(), 'front', 1.5);
    expect(pose.camera[0]).toBeCloseTo(4.5);
    expect(pose.camera[2]).toBeGreaterThan(25);
  });

  it('closes in on the selected object, or falls back to the overview', () => {
    const plan = hall();
    const focus = selectionFocus(plan, { kind: 'item', id: 't1' })!;
    expect(focus.center[0]).toBe(2);
    expect(focus.center[2]).toBe(5);
    const pose = viewPose(plan, 'focus', 1.5, { kind: 'item', id: 't1' });
    expect(pose.target).toEqual(focus.center);
    expect(Math.hypot(pose.camera[0] - 2, pose.camera[2] - 5)).toBeLessThan(5);
    expect(viewPose(plan, 'focus', 1.5, null)).toEqual(viewPose(plan, 'overview', 1.5));
  });
});

describe('framing furniture outside the walls', () => {
  it('widens the overview for a patio but keeps the inside view in the building', () => {
    const plan = planFromLoop(rect(6, 5));
    const withPatio = addItem(plan, createItem('table-round', { x: 3, y: 12 }));
    expect(viewPose(withPatio, 'top', 1).camera[2]).toBeGreaterThan(viewPose(plan, 'top', 1).camera[2]);
    expect(viewPose(withPatio, 'inside', 1).camera).toEqual(viewPose(plan, 'inside', 1).camera);
  });
});
