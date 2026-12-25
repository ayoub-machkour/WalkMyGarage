/** Upper bounds that keep geometry generation finite, for files and typed values alike. */
export const LIMITS = {
  /** Item width, depth and height, in metres. */
  itemSize: 100,
  itemElevation: 100,
  /** Opening width, height and sill, in metres. */
  openingSize: 50,
  /** Cap on repeated parts (stair steps, shutter slats, plan treads). */
  repeats: 200,
} as const;

export const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

/** Bounded count for repeated geometry. */
export const repeatCount = (n: number) => clamp(Math.round(n), 1, LIMITS.repeats);
