import type { PointerEvent } from 'react';
import { useViewStore } from './viewStore';
import { held, type WalkAction } from './walkInput';

/** A press-and-hold button that drives the walker, for touch screens. */
function PadButton({ action, label, title }: { action: WalkAction; label: string; title: string }) {
  const press = (e: PointerEvent) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    held.add(action);
  };
  const release = () => held.delete(action);
  return (
    <button className={`pad-${action}`} aria-label={title} title={title} onPointerDown={press} onPointerUp={release} onPointerCancel={release}>
      {label}
    </button>
  );
}

/** Instructions, an exit button and an on-screen pad while walking. */
export function WalkOverlay() {
  const stop = useViewStore((s) => s.stopWalk);
  return (
    <>
      <div className="walk-hint" role="status">
        <strong>Walking</strong> W A S D (or Z Q S D) or the arrows to move, drag to look, Shift to run
        <button onClick={stop} title="Leave the walk (Esc)">Exit walk</button>
      </div>
      <div className="walk-pad" role="group" aria-label="Walk pad">
        <PadButton action="forward" label="▲" title="Walk forward" />
        <PadButton action="turnLeft" label="◀" title="Turn left" />
        <PadButton action="turnRight" label="▶" title="Turn right" />
        <PadButton action="back" label="▼" title="Walk back" />
      </div>
    </>
  );
}
