import { usePlanStore } from '../store/planStore';
import { loadTemplate } from '../ui/templates';
import { pickUnderlayImage } from '../ui/underlayImport';
import { useEditorStore } from './editorStore';

/** Shown on an empty plan so the next step is obvious. */
export function EmptyState() {
  const hasWalls = usePlanStore((s) => Object.keys(s.plan.walls).length > 0);
  const tool = usePlanStore((s) => s.tool);
  const drawing = useEditorStore((s) => s.chainStart !== null);
  const setTool = usePlanStore((s) => s.setTool);
  if (hasWalls || drawing) return null;
  const startWith = (t: 'rect' | 'wall') => setTool(t);
  return (
    <div className="empty-state" role="dialog" aria-label="Start your plan">
      <h2>Start your plan</h2>
      <p className="muted">Draw straight on the grid. Sizes are in metres; you can type exact values while drawing.</p>
      <div className="empty-actions">
        <button className={`choice${tool === 'rect' ? ' on' : ''}`} onClick={() => startWith('rect')}>
          <strong>Draw a room</strong>
          <span>Click two corners, or one corner then type 9x16</span>
        </button>
        <button className={`choice${tool === 'wall' ? ' on' : ''}`} onClick={() => startWith('wall')}>
          <strong>Draw walls</strong>
          <span>Click from corner to corner, type lengths like 4.5</span>
        </button>
        <button className="choice" onClick={pickUnderlayImage}>
          <strong>Trace a plan image</strong>
          <span>Load a photo or scan, calibrate, then draw over it</span>
        </button>
        <button className="choice" onClick={() => loadTemplate('garage')}>
          <strong>Start from the garage</strong>
          <span>9.02 × 25.55 m with columns, stairs and shutters</span>
        </button>
      </div>
    </div>
  );
}
