import type { Id, Plan, Vec2 } from '../model/types';

export interface Picked {
  kind: 'item' | 'wall';
  ids: Id[];
}

/**
 * What a drag rectangle selects: the objects whose centre lies inside it, or, when there are
 * none, the walls lying completely inside it. Null when it holds nothing.
 */
export function pickInRect(plan: Plan, a: Vec2, b: Vec2): Picked | null {
  const minX = Math.min(a.x, b.x);
  const maxX = Math.max(a.x, b.x);
  const minY = Math.min(a.y, b.y);
  const maxY = Math.max(a.y, b.y);
  const inside = (p: Vec2) => p.x >= minX && p.x <= maxX && p.y >= minY && p.y <= maxY;
  const items = Object.values(plan.items).filter(inside);
  if (items.length > 0) return { kind: 'item', ids: items.map((i) => i.id) };
  const walls = Object.values(plan.walls).filter((w) => {
    const from = plan.nodes[w.a];
    const to = plan.nodes[w.b];
    return from && to && inside(from) && inside(to);
  });
  return walls.length > 0 ? { kind: 'wall', ids: walls.map((w) => w.id) } : null;
}
