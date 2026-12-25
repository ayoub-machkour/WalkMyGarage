/** Arrow-key step: one unit of the last shown digit, ten with Shift. */
export function stepValue(value: number, direction: 1 | -1, digits: number, big: boolean, min = -Infinity, max = Infinity): number {
  const unit = 10 ** -digits;
  const next = value + direction * unit * (big ? 10 : 1);
  const rounded = Math.round(next / unit) * unit;
  return Math.min(max, Math.max(min, Number(rounded.toFixed(digits))));
}

/** ArrowUp / ArrowDown to a step direction, or null for any other key. */
export function arrowDirection(key: string): 1 | -1 | null {
  if (key === 'ArrowUp') return 1;
  if (key === 'ArrowDown') return -1;
  return null;
}
