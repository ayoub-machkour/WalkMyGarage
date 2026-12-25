import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { derivePlanGeometry } from '../geometry/derive';
import { distance } from '../geometry/vec';
import { setWallLength } from '../model/stretch';
import { usePlanStore } from '../store/planStore';
import { calibrateUnderlay } from '../model/underlay';
import { useEditorStore } from './editorStore';
import { TOOL_HINTS } from './hints';
import { InlineInput } from './InlineInput';
import { DimensionsLayer, dimensionLine } from './layers/DimensionsLayer';
import { DraftLayer } from './layers/DraftLayer';
import { GridLayer } from './layers/GridLayer';
import { HandlesLayer } from './layers/HandlesLayer';
import { OpeningsLayer } from './layers/OpeningsLayer';
import { RoomsLayer } from './layers/RoomsLayer';
import { UnderlayLayer } from './layers/UnderlayLayer';
import { WallsLayer } from './layers/WallsLayer';
import { createTool, type PointerInput } from './tools';
import { registerSnapshotSource } from '../ui/snapshot';
import { svgToPng } from './svgToPng';
import { boundsOf, fitBounds, pan, toPlan, toScreen, zoomAt } from './viewport';

const PICK_PX = 9;

function isTyping(target: EventTarget | null): boolean {
  return target instanceof HTMLElement && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT');
}

export function PlanEditor() {
  const plan = usePlanStore((s) => s.plan);
  const tool = usePlanStore((s) => s.tool);
  const selection = usePlanStore((s) => s.selection);
  const editor = useEditorStore();
  const { viewport: vp } = editor;
  const svgRef = useRef<SVGSVGElement>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const panRef = useRef<{ x: number; y: number } | null>(null);
  const spaceDown = useRef(false);

  const geometry = useMemo(() => derivePlanGeometry(plan), [plan]);
  const handler = useMemo(() => createTool(tool), [tool]);
  useEffect(() => () => handler.onCancel?.(), [handler]);

  // Track size and fit the plan the first time we know it, and on request.
  useEffect(() => {
    const el = svgRef.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setSize({ width: entry.contentRect.width, height: entry.contentRect.height });
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const fitted = useRef(-1);
  useEffect(() => {
    if (size.width === 0 || fitted.current === editor.fitNonce) return;
    fitted.current = editor.fitNonce;
    const bounds = boundsOf(Object.values(usePlanStore.getState().plan.nodes));
    editor.patch({ viewport: fitBounds(bounds, size.width, size.height) });
  }, [size, editor.fitNonce, editor]);

  const toInput = useCallback(
    (e: { clientX: number; clientY: number; shiftKey: boolean; button: number }): PointerInput => {
      const rect = svgRef.current!.getBoundingClientRect();
      const current = useEditorStore.getState().viewport;
      const screen = { x: e.clientX - rect.left, y: e.clientY - rect.top };
      return { point: toPlan(current, screen), radius: PICK_PX / current.scale, free: e.shiftKey, button: e.button };
    },
    [],
  );

  useEffect(() => {
    registerSnapshotSource('2d', () => svgToPng(svgRef.current!));
    return () => registerSnapshotSource('2d', null);
  }, []);

  // Wheel zoom needs a non-passive listener to prevent page scroll.
  useEffect(() => {
    const el = svgRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const rect = el.getBoundingClientRect();
      const state = useEditorStore.getState();
      const factor = Math.exp(-e.deltaY * 0.0015);
      state.patch({ viewport: zoomAt(state.viewport, { x: e.clientX - rect.left, y: e.clientY - rect.top }, factor) });
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (isTyping(e.target)) return;
      if (e.key === ' ') spaceDown.current = true;
      if (!e.ctrlKey && !e.metaKey && handler.onKey?.(e)) e.preventDefault();
    };
    const up = (e: KeyboardEvent) => {
      if (e.key === ' ') spaceDown.current = false;
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, [handler]);

  const onPointerDown = (e: ReactPointerEvent<SVGSVGElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    if (e.button === 1 || (e.button === 0 && spaceDown.current)) {
      panRef.current = { x: e.clientX, y: e.clientY };
      return;
    }
    handler.onDown?.(toInput(e));
  };
  const onPointerMove = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (panRef.current) {
      const state = useEditorStore.getState();
      state.patch({ viewport: pan(state.viewport, e.clientX - panRef.current.x, e.clientY - panRef.current.y) });
      panRef.current = { x: e.clientX, y: e.clientY };
      return;
    }
    handler.onMove?.(toInput(e));
  };
  const onPointerUp = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (panRef.current) {
      panRef.current = null;
      return;
    }
    handler.onUp?.(toInput(e));
  };

  const select = usePlanStore((s) => s.select);
  const apply = usePlanStore((s) => s.apply);
  const selectedWall = selection?.kind === 'wall' ? selection.id : null;
  const hover = editor.hover;
  const editing = editor.editingWall && plan.walls[editor.editingWall] ? editor.editingWall : null;
  const calibrationReady = tool === 'calibrate' && editor.calibration.length === 2 && plan.underlay;

  return (
    <div className={`plan-editor tool-${tool}`}>
      <svg
        ref={svgRef}
        role="application"
        aria-label="2D plan editor"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerLeave={() => editor.patch({ hover: { kind: 'none' } })}
        onDoubleClick={() => tool === 'wall' && handler.onCancel?.()}
        onContextMenu={(e) => {
          e.preventDefault();
          handler.onCancel?.();
        }}
      >
        <GridLayer vp={vp} />
        <UnderlayLayer vp={vp} underlay={plan.underlay} />
        <RoomsLayer vp={vp} rooms={geometry.rooms} names={plan.roomNames} selectedKey={selection?.kind === 'room' ? selection.id : null} />
        <WallsLayer
          vp={vp}
          plan={plan}
          geometry={geometry}
          selectedWall={selectedWall}
          hoveredWall={hover.kind === 'wall' ? hover.id : null}
        />
        <OpeningsLayer vp={vp} plan={plan} selected={selection?.kind === 'opening' ? selection.id : null} />
        <DimensionsLayer
          vp={vp}
          plan={plan}
          geometry={geometry}
          showAll={editor.showDimensions}
          selectedWall={selectedWall}
          onSelect={(id) => select({ kind: 'wall', id })}
          onEdit={(id) => editor.patch({ editingWall: id })}
        />
        {tool === 'select' && (
          <HandlesLayer
            vp={vp}
            plan={plan}
            selectedNode={selection?.kind === 'node' ? selection.id : null}
            hoveredNode={hover.kind === 'node' ? hover.id : null}
          />
        )}
        <DraftLayer
          vp={vp}
          plan={plan}
          tool={tool}
          chainStart={editor.chainStart}
          cursor={editor.cursor}
          snapKind={editor.snapKind}
          typed={editor.typed}
          ghost={editor.ghost}
          calibration={editor.calibration}
        />
      </svg>

      {editing && (
        <InlineInput
          key={editing}
          at={dimensionLine(vp, plan, geometry, editing).label}
          initial={distance(plan.nodes[plan.walls[editing]!.a]!, plan.nodes[plan.walls[editing]!.b]!)}
          onCommit={(value) => {
            apply((p) => setWallLength(p, editing, value));
            editor.patch({ editingWall: null });
          }}
          onCancel={() => editor.patch({ editingWall: null })}
        />
      )}

      {calibrationReady && (
        <InlineInput
          key={`${editor.calibration[0]!.x},${editor.calibration[1]!.x}`}
          label="Real distance"
          at={toScreen(vp, editor.calibration[1]!)}
          initial={distance(editor.calibration[0]!, editor.calibration[1]!)}
          onCommit={(real) => {
            const [p1, p2] = editor.calibration;
            if (p1 && p2) apply((p) => calibrateUnderlay(p, p1, p2, real));
            editor.patch({ calibration: [] });
          }}
          onCancel={() => editor.patch({ calibration: [] })}
        />
      )}

      <div className="canvas-hint">{TOOL_HINTS[tool]}</div>
    </div>
  );
}
