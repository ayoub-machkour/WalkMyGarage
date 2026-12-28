import type { Tool } from '../store/planStore';

export const TOOL_HINTS: Record<Tool, string> = {
  select: 'Drag corners, walls or openings · double-click a dimension to type a length · drag empty space to pan · Shift-drag a rectangle to select many (Ctrl+A all, Ctrl+D duplicate, Ctrl+C / Ctrl+V copy and paste)',
  wall: 'Click to start · type a length then Enter (4.5 or 4.5<90 for an angle) · double-click or Esc to stop · Shift disables snap',
  rect: 'Click two opposite corners, or click one corner and type a size like 9x16 then Enter',
  block: 'Draw the footprint like a sketch: click two corners or type 3x0.8, then set its height (extrude) in the panel',
  tables: 'Draw the area to furnish (a terrace, a corner): click two corners or type 6x3. Set style and count in the Library tab',
  door: 'Click on a wall to place a door',
  window: 'Click on a wall to place a window',
  shutter: 'Click on a wall to place a motorised metal garage door',
  measure: 'Click two things (objects, walls, doors, corners) to read the distance between them · click again to start over · Esc to clear',
  calibrate: 'Click two points on the underlay whose real distance you know',
};
