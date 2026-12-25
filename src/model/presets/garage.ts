/**
 * The owner's garage (RN105), from the dimensioned plan photo. Printed figures
 * are exact; figures marked "est." were scaled from the photo (±10-15 cm) and
 * should be checked on site. Distances `d` are measured from the façade's outer
 * face towards the back; the façade is drawn at the bottom of the plan.
 */
import { emptyPlan } from '../defaults';
import { addItem, createItem } from '../items';
import { addOpening, updateOpening, type OpeningPatch } from '../openings';
import { findWallNear } from '../queries';
import type { OpeningKind, Plan, Vec2 } from '../types';
import { addWall } from '../walls';

const FACADE_WIDTH = 9.02; // printed
const SIDE_WALL = 0.2; // printed
const LEFT_LENGTH = 25.55; // printed (total, left side)
const RIGHT_LENGTH = 15.98; // printed (right side)
/** Not visible in the photo (top cut off): assumed width of the rear part. */
const REAR_WIDTH = 4.6;
const HEIGHT = 3.6; // est.: bays are 3.00 high with a lintel above

/** Façade, left to right: column, bay, column, bay, column, bay, column (printed). */
const FACADE = [0.23, 2.7, 0.2, 2.7, 0.21, 2.75, 0.23];

const STAIR = {
  fromFacade: 6.4, // printed: façade to the staircase front wall
  inner: { width: 3.5, depth: 2.4 }, // printed
  frontBack: 0.15, // printed
  right: 0.2, // printed
};

const half = SIDE_WALL / 2;
const xLeft = half;
const xRight = FACADE_WIDTH - half;
/** Plan y for a distance from the façade (façade at the bottom of the screen). */
const fy = (d: number) => LEFT_LENGTH - d;
const at = (x: number, d: number): Vec2 => ({ x, y: fy(d) });

function addOpeningAt(plan: Plan, p: Vec2, kind: OpeningKind, patch: OpeningPatch): Plan {
  const hit = findWallNear(plan, p, 0.15);
  if (!hit) throw new Error(`garage preset: no wall at ${p.x},${p.y}`);
  const before = new Set(Object.keys(plan.openings));
  const next = addOpening(plan, hit.wall.id, kind, hit.offset);
  const id = Object.keys(next.openings).find((k) => !before.has(k))!;
  return updateOpening(next, id, { ...patch, offset: hit.offset });
}

function column(plan: Plan, x: number, d: number, w = 0.25, depth = w): Plan {
  return addItem(plan, { ...createItem('column', at(x, d)), width: w, depth, height: HEIGHT });
}

export function garagePlan(): Plan {
  let plan: Plan = {
    ...emptyPlan('Garage RN105 (approx.)'),
    settings: { ...emptyPlan().settings, defaultWallHeight: HEIGHT, defaultWallThickness: SIDE_WALL, defaultFloor: 'stone' },
  };
  const wall = (a: Vec2, b: Vec2, thickness = SIDE_WALL) => {
    plan = addWall(plan, a, b, { thickness, height: HEIGHT }).plan;
  };

  // Outline: façade, right side, step to the narrower rear part, back, left side.
  const outline = [
    at(xLeft, half),
    at(xRight, half),
    at(xRight, RIGHT_LENGTH - half),
    at(REAR_WIDTH, RIGHT_LENGTH - half),
    at(REAR_WIDTH, LEFT_LENGTH - half),
    at(xLeft, LEFT_LENGTH - half),
  ];
  outline.forEach((p, i) => wall(p, outline[(i + 1) % outline.length]!));

  // Staircase core against the left wall.
  const front = STAIR.fromFacade + STAIR.frontBack / 2;
  const back = STAIR.fromFacade + STAIR.frontBack + STAIR.inner.depth + STAIR.frontBack / 2;
  const right = SIDE_WALL + STAIR.inner.width + STAIR.right / 2;
  wall(at(xLeft, front), at(right, front), STAIR.frontBack);
  wall(at(xLeft, back), at(right, back), STAIR.frontBack);
  wall(at(right, front), at(right, back), STAIR.right);

  // Façade bays: motorised shutters over glass, entrance door in the middle bay.
  let x = 0;
  const bays: number[] = [];
  FACADE.forEach((w, i) => {
    if (i % 2 === 1) bays.push(x + w / 2);
    x += w;
  });
  bays.forEach((cx, i) => {
    plan = addOpeningAt(plan, at(cx, half), 'shutter', {
      width: FACADE[i * 2 + 1]!,
      height: 3.0,
      sill: 0,
      closed: false,
      infill: i === 1 ? 'door' : 'glass',
    });
  });

  // Left wall: four windows ≈1.40 wide (est.), and the staircase door ≈0.90 (est.).
  for (const d of [1.8, 5.1, 10.7, 13.7]) {
    plan = addOpeningAt(plan, at(xLeft, d), 'window', { width: 1.4, height: 1.4, sill: 1.0 });
  }
  plan = addOpeningAt(plan, at(xLeft, (front + back) / 2), 'door', { width: 0.9, height: 2.1, sill: 0 });

  // Stairs: two 1.25 m flights either side of a 1.00 m well (printed), U-turn.
  const stairDepth = STAIR.inner.depth - 0.2;
  const stairD = (front + back) / 2;
  const flight = (x: number, rotation: number, elevation: number) => ({
    ...createItem('stairs', at(x, stairD)),
    width: 1.25,
    depth: stairDepth,
    height: HEIGHT / 2,
    rotation,
    elevation,
  });
  plan = addItem(plan, flight(SIDE_WALL + 0.625, 0, 0));
  plan = addItem(plan, flight(SIDE_WALL + STAIR.inner.width - 0.625, Math.PI, HEIGHT / 2));

  // 21 structural columns.
  const facadeD = 0.15;
  const pos = (i: number) => FACADE.slice(0, i).reduce((a, b) => a + b, 0) + FACADE[i]! / 2;
  plan = column(plan, pos(0), facadeD, 0.23, 0.3);
  plan = column(plan, pos(2), facadeD, 0.2, 0.3);
  plan = column(plan, pos(4), facadeD, 0.21, 0.3);
  plan = column(plan, pos(6), facadeD, 0.23, 0.3);
  for (const d of [3.6, 6.65, 9.2, 12.15, 15.2]) plan = column(plan, SIDE_WALL + 0.025, d); // est. spacing
  for (const d of [2.65, 5.75, 8.3, 11.3, 14.4]) plan = column(plan, FACADE_WIDTH - SIDE_WALL - 0.025, d); // est.
  plan = column(plan, pos(2), 3.4); // freestanding front (est. 3.4 behind façade)
  plan = column(plan, pos(4), 3.4);
  plan = column(plan, right, back + 2.9); // freestanding rear (est.)
  plan = column(plan, right, front); // staircase corners
  plan = column(plan, right, back);
  plan = column(plan, SIDE_WALL + 0.8, front); // in the staircase front wall (est.)
  plan = column(plan, right, back + 6.0, 0.25, 0.5); // rear shaded strip, double square (est.)
  return plan;
}

export const GARAGE_NOTES = {
  facadeWidth: FACADE_WIDTH,
  leftLength: LEFT_LENGTH,
  rightLength: RIGHT_LENGTH,
  rearWidthAssumed: REAR_WIDTH,
};
