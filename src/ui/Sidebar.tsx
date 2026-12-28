import { useState } from 'react';
import { selectedIds, usePlanStore } from '../store/planStore';
import { LibraryPanel } from './library/LibraryPanel';
import { ItemGroupPanel, WallGroupPanel } from './panels/GroupPanel';
import { ItemPanel } from './panels/ItemPanel';
import { NodePanel } from './panels/NodePanel';
import { OpeningPanel } from './panels/OpeningPanel';
import { PlanPanel } from './panels/PlanPanel';
import { RoomPanel } from './panels/RoomPanel';
import { UnderlayPanel } from './panels/UnderlayPanel';
import { UpperWindowPanel } from './panels/UpperWindowPanel';
import { WallPanel } from './panels/WallPanel';

function SelectionPanel({ hint }: { hint: boolean }) {
  const selection = usePlanStore((s) => s.selection);
  const group = usePlanStore((s) => s.group);
  if (group.length > 0 && selection?.kind === 'wall') return <WallGroupPanel ids={selectedIds({ selection, group }, 'wall')} />;
  if (group.length > 0 && selection?.kind === 'item') return <ItemGroupPanel ids={selectedIds({ selection, group }, 'item')} />;
  switch (selection?.kind) {
    case 'wall':
      return <WallPanel id={selection.id} />;
    case 'opening':
      return <OpeningPanel id={selection.id} />;
    case 'node':
      return <NodePanel id={selection.id} />;
    case 'room':
      return <RoomPanel roomKey={selection.id} />;
    case 'item':
      return <ItemPanel id={selection.id} />;
    case 'facade':
      return <UpperWindowPanel kind={selection.id} />;
    default:
      return hint ? <p className="muted empty-selection">Select a wall, corner, opening, object or room to edit it.</p> : null;
  }
}

type Tab = 'library' | 'edit';

export function Sidebar({ open, onToggle }: { open: boolean; onToggle: () => void }) {
  const [tab, setTab] = useState<Tab>('library');
  return (
    <aside className={`sidebar${open ? '' : ' collapsed'}`}>
      <button className="sidebar-toggle" onClick={onToggle} aria-label={open ? 'Collapse sidebar' : 'Expand sidebar'}>
        {open ? '‹' : '›'}
      </button>
      {open && (
        <div className="sidebar-scroll">
          <div className="tabs" role="tablist">
            <button role="tab" aria-selected={tab === 'library'} className={tab === 'library' ? 'on' : ''} onClick={() => setTab('library')}>
              Library
            </button>
            <button role="tab" aria-selected={tab === 'edit'} className={tab === 'edit' ? 'on' : ''} onClick={() => setTab('edit')}>
              Plan settings
            </button>
          </div>
          <SelectionPanel hint={tab === 'edit'} />
          {tab === 'library' ? (
            <LibraryPanel />
          ) : (
            <>
              <PlanPanel />
              <UnderlayPanel />
            </>
          )}
        </div>
      )}
    </aside>
  );
}
