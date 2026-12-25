import { addOpening } from '../model/openings';
import { planFromLoop, rect } from '../test/fixtures';
import { hitTest } from '../geometry/hitTest';
import { parseLength, parseRectSize, parseTypedSegment } from './typedInput';
import { fitBounds, toPlan, toScreen, zoomAt } from './viewport';

describe('viewport', () => {
  it('round-trips screen and plan coordinates', () => {
    const v = { scale: 50, ox: 10, oy: 20 };
    const p = { x: 3, y: -2 };
    expect(toPlan(v, toScreen(v, p))).toEqual(p);
  });

  it('zooms around the cursor', () => {
    const v = { scale: 50, ox: 0, oy: 0 };
    const cursor = { x: 200, y: 100 };
    const before = toPlan(v, cursor);
    const after = toPlan(zoomAt(v, cursor, 2), cursor);
    expect(after.x).toBeCloseTo(before.x);
    expect(after.y).toBeCloseTo(before.y);
  });

  it('fits bounds into the screen', () => {
    const v = fitBounds({ minX: 0, minY: 0, maxX: 10, maxY: 5 }, 1120, 620, 60);
    expect(v.scale).toBe(100);
    expect(toScreen(v, { x: 5, y: 2.5 })).toEqual({ x: 560, y: 310 });
  });
});

describe('typed input', () => {
  it('parses lengths with either decimal separator', () => {
    expect(parseTypedSegment('4.5')).toEqual({ length: 4.5 });
    expect(parseTypedSegment('4,5')).toEqual({ length: 4.5 });
    expect(parseLength('3,25')).toBe(3.25);
  });

  it('parses polar input', () => {
    const seg = parseTypedSegment('2<90')!;
    expect(seg.length).toBe(2);
    expect(Math.sin(seg.angle!)).toBeCloseTo(-1); // up on screen
  });

  it('rejects garbage', () => {
    expect(parseTypedSegment('')).toBeNull();
    expect(parseTypedSegment('abc')).toBeNull();
    expect(parseTypedSegment('0')).toBeNull();
    expect(parseLength('-2')).toBeNull();
  });
});

describe('hitTest', () => {
  const base = planFromLoop(rect(4, 3));
  const top = Object.values(base.walls).find((w) => base.nodes[w.a]!.y === 0 && base.nodes[w.b]!.y === 0)!;
  const plan = addOpening(base, top.id, 'window', 2, 'win');

  it('prioritises corners, then openings, walls and rooms', () => {
    expect(hitTest(plan, { x: 0.02, y: 0.01 }, 0.15).kind).toBe('node');
    expect(hitTest(plan, { x: 2, y: 0.02 }, 0.15)).toEqual({ kind: 'opening', id: 'win' });
    expect(hitTest(plan, { x: 0.05, y: 1.5 }, 0.15).kind).toBe('wall');
    expect(hitTest(plan, { x: 2, y: 1.5 }, 0.15).kind).toBe('room');
    expect(hitTest(plan, { x: 10, y: 10 }, 0.15).kind).toBe('none');
  });

  it('picks a garage door from its symbol in front of the wall', () => {
    const withShutter = addOpening(base, top.id, 'shutter', 2, 'gd');
    expect(hitTest(withShutter, { x: 2, y: -0.5 }, 0.15)).toEqual({ kind: 'opening', id: 'gd' });
    expect(hitTest(withShutter, { x: 2, y: 0.5 }, 0.15)).toEqual({ kind: 'opening', id: 'gd' });
    expect(hitTest(withShutter, { x: 2, y: 1.5 }, 0.15).kind).toBe('room');
  });
});

describe('parseRectSize', () => {
  it('reads WxD sizes', () => {
    expect(parseRectSize('9x16')).toEqual({ width: 9, depth: 16 });
    expect(parseRectSize('8,53 * 25,24')).toEqual({ width: 8.53, depth: 25.24 });
    expect(parseRectSize('9')).toBeNull();
  });
});
