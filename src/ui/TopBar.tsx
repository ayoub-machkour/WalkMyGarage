import { useRef } from 'react';
import { useEditorStore } from '../editor2d/editorStore';
import { emptyPlan } from '../model/defaults';
import { parsePlan, serializePlan } from '../model/serialize';
import { renamePlan } from '../model/settings';
import { usePlanStore, type Tool } from '../store/planStore';
import { download, readFileAsText, safeFilename } from './fileIO';
import { saveSnapshot } from './snapshot';

const TOOLS: { tool: Tool; label: string; key: string }[] = [
  { tool: 'select', label: 'Select', key: 'V' },
  { tool: 'rect', label: 'Room', key: 'R' },
  { tool: 'wall', label: 'Wall', key: 'W' },
  { tool: 'block', label: 'Block', key: 'B' },
  { tool: 'tables', label: 'Tables', key: 'T' },
  { tool: 'door', label: 'Door', key: 'D' },
  { tool: 'window', label: 'Window', key: 'N' },
  { tool: 'shutter', label: 'Garage door', key: 'G' },
  { tool: 'measure', label: 'Measure', key: 'M' },
];

export function TopBar() {
  const plan = usePlanStore((s) => s.plan);
  const tool = usePlanStore((s) => s.tool);
  const canUndo = usePlanStore((s) => s.history.past.length > 0);
  const canRedo = usePlanStore((s) => s.history.future.length > 0);
  const { setTool, undo, redo, load, apply } = usePlanStore.getState();
  const showDimensions = useEditorStore((s) => s.showDimensions);
  const showTv = useEditorStore((s) => s.showTv);
  const fileInput = useRef<HTMLInputElement>(null);
  const fit = () => useEditorStore.getState().patch({ fitNonce: useEditorStore.getState().fitNonce + 1 });

  const onImport = async (file: File | undefined) => {
    if (!file) return;
    try {
      load(parsePlan(await readFileAsText(file)));
      fit();
    } catch (err) {
      window.alert(err instanceof Error ? err.message : 'Could not open this file');
    }
  };

  return (
    <header className="topbar">
      <div className="brand">
        <span className="logo" aria-hidden>◱</span>
        <input
          key={plan.name}
          className="plan-name"
          aria-label="Plan name"
          defaultValue={plan.name}
          onBlur={(e) => apply((p) => renamePlan(p, e.target.value))}
          onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
        />
      </div>

      <nav className="toolgroup" aria-label="Tools">
        {TOOLS.map((t) => (
          <button key={t.tool} className={tool === t.tool ? 'on' : ''} onClick={() => setTool(t.tool)} title={`${t.label} (${t.key})`}>
            {t.label}
          </button>
        ))}
      </nav>

      <div className="toolgroup">
        <button onClick={undo} disabled={!canUndo} title="Undo (Ctrl+Z)">Undo</button>
        <button onClick={redo} disabled={!canRedo} title="Redo (Ctrl+Y)">Redo</button>
        <button onClick={fit} title="Fit plan (F)">Fit</button>
        <button className={showDimensions ? 'on' : ''} onClick={() => useEditorStore.getState().patch({ showDimensions: !showDimensions })} title="Show all dimensions">
          Dimensions
        </button>
        <button className={showTv ? 'on' : ''} onClick={() => useEditorStore.getState().patch({ showTv: !showTv })} title="Show where each TV can be watched from">
          TV view
        </button>
      </div>

      <div className="toolgroup end">
        <input ref={fileInput} type="file" accept=".json,application/json" hidden onChange={(e) => onImport(e.target.files?.[0])} />
        <button onClick={() => {
            if (!window.confirm('Start a new empty plan? (Undo can bring the current one back.)')) return;
            load(emptyPlan());
            setTool('rect');
          }}>New</button>
        <button onClick={() => fileInput.current?.click()}>Open…</button>
        <button onClick={() => download(`${safeFilename(plan.name)}.json`, serializePlan(plan))}>Save JSON</button>
        <button onClick={() => saveSnapshot('2d', plan.name)} title="Download the 2D plan as PNG">2D image</button>
        <button onClick={() => saveSnapshot('3d', plan.name)} title="Download the 3D view as PNG">3D image</button>
      </div>
    </header>
  );
}
