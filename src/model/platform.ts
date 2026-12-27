import { itemContains } from './items';
import type { Item } from './types';

/** A raised base (podium, deck, dais): everything standing on it is lifted to its top. */
import { isCeilingPanel } from './ceiling';

export const PLATFORM = 'platform';

export const isPlatform = (item: Item): boolean => item.type === PLATFORM;

/** Platforms first, so they are drawn under, and picked after, what stands on them. */
export function drawOrder(items: readonly Item[]): Item[] {
  const under = (i: Item) => isPlatform(i) || isCeilingPanel(i);
  return [...items.filter(isCeilingPanel), ...items.filter(isPlatform), ...items.filter((i) => !under(i))];
}

/**
 * How high a platform lifts `item`: the top of the highest platform under its centre.
 * Platforms do not stack, and wall or ceiling mounted things (TVs, lamps, cameras) stay put.
 */
export function supportHeight(item: Item, items: readonly Item[]): number {
  if (isPlatform(item) || item.elevation > 0) return 0;
  let top = 0;
  for (const base of items) {
    if (isPlatform(base) && itemContains(base, item)) top = Math.max(top, base.elevation + base.height);
  }
  return top;
}
