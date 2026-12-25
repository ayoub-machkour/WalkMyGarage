import { usePlanStore } from '../store/planStore';
import { NodePanel } from './panels/NodePanel';
import { OpeningPanel } from './panels/OpeningPanel';
import { PlanPanel } from './panels/PlanPanel';
import { RoomPanel } from './panels/RoomPanel';
import { UnderlayPanel } from './panels/UnderlayPanel';
import { WallPanel } from './panels/WallPanel';

function SelectionPanel() {
  const selection = usePlanStore((s) => s.selection);
  switch (selection?.kind) {
    case 'wall':
      return <WallPanel id={selection.id} />;
    case 'opening':
      return <OpeningPanel id={selection.id} />;
    case 'node':
      return <NodePanel id={selection.id} />;
    case 'room':
      return <RoomPanel roomKey={selection.id} />;
    default:
      return <p className="muted empty-selection">Select a wall, corner, opening or room to edit it.</p>;
  }
}

export function Sidebar({ open, onToggle }: { open: boolean; onToggle: () => void }) {
  return (
    <aside className={`sidebar${open ? '' : ' collapsed'}`}>
      <button className="sidebar-toggle" onClick={onToggle} aria-label={open ? 'Collapse sidebar' : 'Expand sidebar'}>
        {open ? '‹' : '›'}
      </button>
      {open && (
        <div className="sidebar-scroll">
          <SelectionPanel />
          <PlanPanel />
          <UnderlayPanel />
        </div>
      )}
    </aside>
  );
}
