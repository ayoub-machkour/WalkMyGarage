import { useState } from 'react';
import { PlanEditor } from './editor2d/PlanEditor';
import { Sidebar } from './ui/Sidebar';
import { SplitView } from './ui/SplitView';
import { TopBar } from './ui/TopBar';
import { useAutosave } from './ui/useAutosave';
import { useShortcuts } from './ui/useShortcuts';
import { Viewer3D } from './view3d/Viewer3D';

export function App() {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  useShortcuts();
  useAutosave();
  return (
    <div className="app">
      <TopBar onSnapshot={() => undefined} />
      <div className="workspace">
        <Sidebar open={sidebarOpen} onToggle={() => setSidebarOpen((o) => !o)} />
        <SplitView left={<Viewer3D />} right={<PlanEditor />} />
      </div>
    </div>
  );
}
