/**
 * AutoCAD-style typed input while drawing:
 *   "4.5"     length 4.5 m along the current direction
 *   "4,5"     same, comma decimal separator
 *   "4.5<90"  length 4.5 m at 90° (counter-clockwise from +x, as on screen)
 */
export interface TypedSegment {
  readonly length: number;
  /** Direction in radians in plan coordinates (y down), when an angle was typed. */
  readonly angle?: number;
}

export const TYPED_CHARS = /^[0-9.,<\-xX*]$/;

export function parseTypedSegment(text: string): TypedSegment | null {
  const clean = text.trim().replace(/,/g, '.');
  const match = /^(\d*\.?\d+)(?:<(-?\d*\.?\d+))?$/.exec(clean);
  if (!match) return null;
  const length = Number(match[1]);
  if (!(length > 0)) return null;
  if (match[2] === undefined) return { length };
  // Screen y points down, so a counter-clockwise angle is negative in plan coordinates.
  return { length, angle: (-Number(match[2]) * Math.PI) / 180 };
}

export function parseLength(text: string): number | null {
  const value = Number(text.trim().replace(',', '.'));
  return Number.isFinite(value) && value > 0 ? value : null;
}

/** Room size typed as "9x16" (or "9*16", commas allowed as decimals). */
export function parseRectSize(text: string): { width: number; depth: number } | null {
  const match = /^(\d*[.,]?\d+)\s*[xX*]\s*(\d*[.,]?\d+)$/.exec(text.trim());
  if (!match) return null;
  const width = Number(match[1]!.replace(',', '.'));
  const depth = Number(match[2]!.replace(',', '.'));
  return width > 0 && depth > 0 ? { width, depth } : null;
}
