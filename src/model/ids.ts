import type { Id } from './types';

let counter = 0;

/** Short, collision-resistant id with a readable prefix (e.g. "w_lq3k9a2"). */
export function newId(prefix: string): Id {
  counter = (counter + 1) % 1296;
  const time = Date.now().toString(36).slice(-5);
  const rand = Math.random().toString(36).slice(2, 5);
  return `${prefix}_${time}${counter.toString(36)}${rand}`;
}
