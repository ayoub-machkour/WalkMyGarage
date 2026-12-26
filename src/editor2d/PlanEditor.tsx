import { useEffect, useMemo, useRef, useState } from 'react';
import { itemClearances, setClearance } from '../geometry/clearance';
import { itemSizeLines } from '../geometry/itemSize';
import { resizeItem } from '../model/items';
import { derivePlanGeometry } from '../geometry/derive';
import { distance } from '../geometry/vec';
import { setWallLength } from '../model/stretch';
import { selectedIds, usePlanStore } from '../store/planStore';
import { calibrateUnderlay } from '../model/underlay';
import { useEditorStore } from './editorStore';
import { TOOL_HINTS } from './hints';
import { BaseLayer } from './layers/BaseLayer';
import { CutPopup } from './CutPopup';
import { RelationPopup } from './RelationPopup';
import { EmptyState } from './EmptyState';
import { InlineInput } from './InlineInput';
import { ClearanceLayer, clearanceLabelAt, GuidesLayer } from './layers/ClearanceLayer';
import { MeasureLayer, measureSummary } from './layers/MeasureLayer';
import { ItemSizeLayer, sizeLabelAt } from './layers/ItemSizeLayer';
import { DimensionsLayer, dimensionLine } from './layers/DimensionsLayer';
import { DraftLayer } from './layers/DraftLayer';
import { GridLayer } from './layers/GridLayer';
import { HandlesLayer } from './layers/HandlesLayer';
import { ItemsLayer } from './layers/ItemsLayer';
import { OpeningsLayer } from './layers/OpeningsLayer';
import { RoomsLayer } from './layers/RoomsLayer';
import { TvLayer, tvSummary } from './layers/TvLayer';
import { WalkerLayer } from './layers/WalkerLayer';
import { tvCoverage } from '../geometry/tvView';
import { UnderlayLayer } from './layers/UnderlayLayer';
import { WallsLayer } from './layers/WallsLayer';
import { createTool } from './tools';
import { usePointerRouting } from './usePointerRouting';
import { registerSnapshotSource } from '../ui/snapshot';
import { svgToPng } from './svgToPng';
import type { Vec2 } from '../model/types';
import { hitTest } from '../geometry/hitTest';
import { CropLayer } from './layers/CropLayer';
import { boundsOf, fitBounds, toPlan, toScreen, type Viewport } from './viewport';

function isTyping(target: EventTarget | null): boolean {
  return target instanceof HTMLElement && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT');
}

function MarqueeRect({ vp, a, b }: { vp: Viewport; a: Vec2; b: Vec2 }) {
  const p = toScreen(vp, a);
  const q = toScreen(vp, b);
  return (
    <rect
      className="marquee"
      x={Math.min(p.x, q.x)}
      y={Math.min(p.y, q.y)}
      width={Math.abs(p.x - q.x)}
      height={Math.abs(p.y - q.y)}
      pointerEvents="none"
    />
  );
}

export function PlanEditor() {
  const plan = usePlanStore((s) => s.plan);
  const tool = usePlanStore((s) => s.tool);
  const selection = usePlanStore((s) => s.selection);
  const group = usePlanStore((s) => s.group);
  const selectedWalls = useMemo(() => new Set(selectedIds({ selection, group }, 'wall')), [selection, group]);
  const selectedItems = useMemo(() => new Set(selectedIds({ selection, group }, 'item')), [selection, group]);
  const editor = useEditorStore();
  const { viewport: vp } = editor;
  const svgRef = useRef<SVGSVGElement>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });

  const geometry = useMemo(() => derivePlanGeometry(plan), [plan]);
  const tv = useMemo(() => (editor.showTv ? tvCoverage(plan) : null), [editor.showTv, plan]);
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

  useEffect(() => {
    registerSnapshotSource('2d', () => svgToPng(svgRef.current!));
    return () => registerSnapshotSource('2d', null);
  }, []);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (isTyping(e.target)) return;
      if (!e.ctrlKey && !e.metaKey && handler.onKey?.(e)) e.preventDefault();
    };
    window.addEventListener('keydown', down);
    return () => window.removeEventListener('keydown', down);
  }, [handler]);

  const pointer = usePointerRouting(svgRef, handler);

  const select = usePlanStore((s) => s.select);
  const apply = usePlanStore((s) => s.apply);
  const selectedWall = selection?.kind === 'wall' ? selection.id : null;
  const hover = editor.hover;
  const editing = editor.editingWall && plan.walls[editor.editingWall] ? editor.editingWall : null;
  const selectedItem = selection?.kind === 'item' ? plan.items[selection.id] : undefined;
  const clearances = useMemo(
    () => (selectedItem && group.length === 0 && tool === 'select' ? itemClearances(plan, selectedItem) : []),
    [plan, selectedItem, group, tool],
  );
  const editingClearance = clearances.find((c) => c.side === editor.editingClearance);
  const sizeLines = useMemo(
    () => (selectedItem && group.length === 0 && tool === 'select' ? itemSizeLines(selectedItem) : []),
    [selectedItem, group, tool],
  );
  const editingSize = sizeLines.find((l) => l.side === editor.editingSize);
  const cropping = editor.cropItem && selection?.kind === 'item' && selection.id === editor.cropItem ? plan.items[editor.cropItem] : undefined;
  const calibrationReady = tool === 'calibrate' && editor.calibration.length === 2 && plan.underlay;

  return (
    <div className={`plan-editor tool-${tool}`}>
      <svg
        ref={svgRef}
        role="application"
        aria-label="2D plan editor"
        onPointerDown={pointer.onPointerDown}
        onPointerMove={pointer.onPointerMove}
        onPointerUp={pointer.onPointerUp}
        onPointerCancel={pointer.onPointerCancel}
        onPointerLeave={() => editor.patch({ hover: { kind: 'none' } })}
        onDoubleClick={(e) => {
          if (tool === 'wall') return handler.onCancel?.();
          if (tool !== 'select') return;
          // Double-click an object to crop it with edge handles.
          const rect = svgRef.current!.getBoundingClientRect();
          const at = toPlan(vp, { x: e.clientX - rect.left, y: e.clientY - rect.top });
          const hit = hitTest(plan, at, 9 / vp.scale);
          if (hit.kind === 'item') {
            select({ kind: 'item', id: hit.id });
            editor.patch({ cropItem: hit.id, notice: 'Crop: drag an edge handle inward. Esc or a click elsewhere to finish.' });
          }
        }}
        onContextMenu={(e) => {
          e.preventDefault();
          handler.onCancel?.();
        }}
      >
        <GridLayer vp={vp} />
        <UnderlayLayer vp={vp} underlay={plan.underlay} />
        <BaseLayer vp={vp} plan={plan} />
        <RoomsLayer vp={vp} rooms={geometry.rooms} names={plan.roomNames} selectedKey={selection?.kind === 'room' ? selection.id : null} />
        <WallsLayer
          vp={vp}
          plan={plan}
          geometry={geometry}
          selectedWalls={selectedWalls}
          hoveredWall={hover.kind === 'wall' ? hover.id : null}
        />
        <OpeningsLayer vp={vp} plan={plan} selected={selection?.kind === 'opening' ? selection.id : null} />
        <ItemsLayer
          vp={vp}
          items={Object.values(plan.items)}
          selected={selectedItems}
          hovered={hover.kind === 'item' ? hover.id : null}
        />
        {tv && <TvLayer vp={vp} coverage={tv} />}
        <WalkerLayer vp={vp} />
        <DimensionsLayer
          vp={vp}
          plan={plan}
          geometry={geometry}
          showAll={editor.showDimensions}
          selectedWall={selectedWall}
          onSelect={(id) => select({ kind: 'wall', id })}
          onEdit={(id) => editor.patch({ editingWall: id })}
        />
        <ClearanceLayer vp={vp} clearances={clearances} onEdit={(side) => editor.patch({ editingClearance: side })} />
        <ItemSizeLayer vp={vp} lines={sizeLines} onEdit={(side) => editor.patch({ editingSize: side })} />
        <GuidesLayer vp={vp} guides={editor.guides} />
        {tool === 'select' && cropping && <CropLayer vp={vp} item={cropping} />}
        {tool === 'measure' && <MeasureLayer vp={vp} plan={plan} first={editor.measure.first} second={editor.measure.second} />}
        {editor.marquee && <MarqueeRect vp={vp} a={editor.marquee.a} b={editor.marquee.b} />}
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

      {editingClearance && selectedItem && (
        <InlineInput
          key={`${selectedItem.id}-${editingClearance.side}`}
          label="To wall"
          at={clearanceLabelAt(vp, editingClearance)}
          initial={editingClearance.distance}
          onCommit={(value) => {
            apply((p) => setClearance(p, selectedItem.id, editingClearance.side, value));
            editor.patch({ editingClearance: null });
          }}
          onCancel={() => editor.patch({ editingClearance: null })}
        />
      )}

      {editingSize && selectedItem && (
        <InlineInput
          key={`${selectedItem.id}-${editingSize.side}`}
          label={editingSize.side === 'width' ? 'Width' : 'Depth'}
          at={sizeLabelAt(vp, editingSize)}
          initial={editingSize.value}
          onCommit={(value) => {
            apply((p) => resizeItem(p, selectedItem.id, { [editingSize.side]: value }, editor.anchor));
            editor.patch({ editingSize: null });
          }}
          onCancel={() => editor.patch({ editingSize: null })}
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

      {tool === 'select' && selection?.kind === 'wall' && group.length === 1 && (
        <RelationPopup first={selection.id} second={group[0]!} />
      )}

      {tool === 'select' && selection?.kind === 'item' && group.length === 0 && <CutPopup id={selection.id} />}

      {tool === 'measure' && editor.measure.first && editor.measure.second && (
        <div className="measure-hud" role="status" aria-label="Measurement">
          {(measureSummary(plan, editor.measure.first, editor.measure.second) ?? ['These are gone']).map((line, i) => (
            <div key={line} className={i === 0 ? 'measure-title' : ''}>{line}</div>
          ))}
        </div>
      )}

      {editor.notice && <div className="canvas-notice">{editor.notice}</div>}
      {tv && <div className="tv-summary" role="status">{tvSummary(tv)}</div>}
      <EmptyState />
      <div className="canvas-hint">{TOOL_HINTS[tool]}</div>
    </div>
  );
}
