import { useRef, useState, type ReactNode } from 'react';

interface Props {
  left: ReactNode;
  right: ReactNode;
  initial?: number;
}

/** Two panes with a draggable divider; `ratio` is the left pane's share. */
export function SplitView({ left, right, initial = 0.5 }: Props) {
  const [ratio, setRatio] = useState(initial);
  const container = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);

  return (
    <div
      ref={container}
      className="split"
      style={{ gridTemplateColumns: `${ratio}fr 6px ${1 - ratio}fr` }}
      onPointerMove={(e) => {
        if (!dragging.current || !container.current) return;
        const rect = container.current.getBoundingClientRect();
        setRatio(Math.min(0.85, Math.max(0.15, (e.clientX - rect.left) / rect.width)));
      }}
      onPointerUp={() => (dragging.current = false)}
    >
      <div className="pane">{left}</div>
      <div
        className="divider"
        role="separator"
        aria-orientation="vertical"
        onPointerDown={(e) => {
          dragging.current = true;
          e.currentTarget.parentElement?.setPointerCapture(e.pointerId);
        }}
        onDoubleClick={() => setRatio(0.5)}
      />
      <div className="pane">{right}</div>
    </div>
  );
}
