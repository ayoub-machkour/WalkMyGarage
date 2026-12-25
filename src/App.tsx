import { lazy, Suspense, useState } from 'react';
import { PlanEditor } from './editor2d/PlanEditor';
import { DragGhost } from './ui/library/DragGhost';
import { Sidebar } from './ui/Sidebar';
import { SplitView } from './ui/SplitView';
import { TopBar } from './ui/TopBar';
import { useAutosave } from './ui/useAutosave';
import { useShortcuts } from './ui/useShortcuts';

// Three.js is large: load it after the 2D editor is already usable.
const Viewer3D = lazy(() => import('./view3d/Viewer3D').then((m) => ({ default: m.Viewer3D })));

export function App() {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  useShortcuts();
  useAutosave();
  return (
    <div className="app">
      <TopBar />
      <div className="workspace">
        <Sidebar open={sidebarOpen} onToggle={() => setSidebarOpen((o) => !o)} />
        <SplitView
          left={
            <Suspense fallback={<div className="viewer3d loading">Loading 3D…</div>}>
              <Viewer3D />
            </Suspense>
          }
          right={<PlanEditor />}
        />
      </div>
      <DragGhost />
    </div>
  );
}
