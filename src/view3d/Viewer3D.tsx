import { OrbitControls } from '@react-three/drei';
import { Canvas } from '@react-three/fiber';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { Plane } from 'three';
import { derivePlanGeometry } from '../geometry/derive';
import { updateSettings } from '../model/settings';
import { selectedIds, usePlanStore } from '../store/planStore';
import { registerSnapshotSource } from '../ui/snapshot';
import { GPU_OPTIONS, isGpuPreference, isIntegratedGpu, loadGpuPreference, rendererName, saveGpuPreference, type GpuPreference } from './gpu';
import { CAMERA_VIEWS } from './cameraViews';
import { CameraRig } from './CameraRig';
import { TourOverlay } from './TourOverlay';
import { TourRig } from './TourRig';
import { WalkOverlay } from './WalkOverlay';
import { WalkRig } from './WalkRig';
import { CUT_PLANES, CutPlanes } from './cutaway';
import { Cornice3D } from './Cornice3D';
import { Floors3D } from './Floors3D';
import { Base3D } from './Base3D';
import { InteriorLights } from './InteriorLights';
import { Items3D } from './Items3D';
import { UpperFloors3D } from './UpperFloors3D';
import { updateUpper } from '../model/upper';
import { Openings3D } from './Openings3D';
import { Roof3D } from './Roof3D';
import { isClick } from './selectOnClick';
import { frameScene } from './sceneBounds';
import { Stage } from './Stage';
import { useViewStore } from './viewStore';
import { Walls3D } from './Walls3D';

const NO_PLANES: Plane[] = [];
const ignore = () => undefined;
/** The camera views a shared, view-only copy offers. */
const SHARED_VIEWS: readonly string[] = ['overview', 'top', 'front'];

/** Live 3D model of the plan; rebuilt from the same derived geometry as the 2D view. */
export function Viewer3D({ readOnly = false }: { readOnly?: boolean }) {
  const plan = usePlanStore((s) => s.plan);
  const selection = usePlanStore((s) => s.selection);
  const storeSelect = usePlanStore((s) => s.select);
  // A shared, view-only copy cannot select (and so cannot edit) anything.
  const select = readOnly ? ignore : storeSelect;
  const group = usePlanStore((s) => s.group);
  const storeToggle = usePlanStore((s) => s.toggleSelect);
  const toggleSelect = readOnly ? ignore : storeToggle;
  const selectedWalls = useMemo(() => new Set(selectedIds({ selection, group }, 'wall')), [selection, group]);
  const selectedItems = useMemo(() => new Set(selectedIds({ selection, group }, 'item')), [selection, group]);
  const apply = usePlanStore((s) => s.apply);
  const realistic = useViewStore((s) => s.realistic);
  const toggleRealistic = useViewStore((s) => s.toggleRealistic);
  const cutaway = useViewStore((s) => s.cutaway);
  const toggleCutaway = useViewStore((s) => s.toggleCutaway);
  const requestView = useViewStore((s) => s.requestView);
  const items = useMemo(() => Object.values(plan.items), [plan.items]);
  const [gpu, setGpu] = useState<GpuPreference>(loadGpuPreference);
  const [renderer, setRenderer] = useState<string | null>(null);
  const walking = useViewStore((s) => s.walking);
  const touring = useViewStore((s) => s.touring);
  const startTour = useViewStore((s) => s.startTour);
  const startWalk = useViewStore((s) => s.startWalk);
  const stopWalk = useViewStore((s) => s.stopWalk);
  const currentView = useViewStore((s) => s.view?.name ?? 'overview');
  const geometry = useMemo(() => derivePlanGeometry(plan), [plan]);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const downAt = useRef<{ x: number; y: number } | null>(null);

  // Lighting and ground follow the plan's extent; the camera is framed by CameraRig.
  const frame = useMemo(() => frameScene(plan), [plan]);

  useEffect(() => {
    registerSnapshotSource('3d', async () => canvasRef.current?.toDataURL('image/png') ?? '');
    return () => registerSnapshotSource('3d', null);
  }, []);

  const upperButton = (
    <button
      className={plan.settings.upper?.on ? 'on' : ''}
      title="Show or hide the residential floors above the garage"
      onClick={() => {
        apply((p) => updateUpper(p, { on: !p.settings.upper?.on }));
        // The cutaway saws the building off at 1.2 m, so it would hide the floors again.
        if (!plan.settings.upper?.on && cutaway) toggleCutaway();
      }}
    >
      Upper floors
    </button>
  );

  return (
    <div className="viewer3d" onPointerDown={(e) => (downAt.current = { x: e.clientX, y: e.clientY })}>
      <Canvas
        // A new context is the only way to change the GPU hint, so the canvas restarts with it.
        key={gpu}
        ref={canvasRef}
        shadows
        frameloop="demand"
        dpr={[1, 2]}
        gl={{ preserveDrawingBuffer: true, antialias: true, toneMappingExposure: 0.95, powerPreference: gpu }}
        camera={{ position: frame.camera, fov: 40, near: 0.1, far: 500 }}
        onPointerMissed={(e) => isClick(downAt.current, e) && select(null)}
        onCreated={({ gl }) => {
          gl.localClippingEnabled = true;
          setRenderer(rendererName(gl.getContext()));
        }}
      >
        <Stage frame={frame} />
        <Base3D plan={plan} />
        <Floors3D
          plan={plan}
          rooms={geometry.rooms}
          selectedKey={selection?.kind === 'room' ? selection.id : null}
          onSelect={(id) => select({ kind: 'room', id })}
        />
        <CutPlanes.Provider value={cutaway && !walking && !touring ? CUT_PLANES : NO_PLANES}>
          <Walls3D
            plan={plan}
            geometry={geometry}
            selectedWalls={selectedWalls}
            onSelect={(id, additive) => (additive ? toggleSelect('wall', id) : select({ kind: 'wall', id }))}
          />
          <Openings3D plan={plan} selected={selection?.kind === 'opening' ? selection.id : null} onSelect={(id) => select({ kind: 'opening', id })} />
        </CutPlanes.Provider>
        <Items3D
          items={items}
          selected={selectedItems}
          showCeilings={walking || touring || (!cutaway && plan.settings.showRoof)}
          onSelect={(id, additive) => (additive ? toggleSelect('item', id) : select({ kind: 'item', id }))}
        />
        <InteriorLights items={items} />
        {(!cutaway || walking || touring) && <Cornice3D plan={plan} />}
        {(!cutaway || walking || touring) && <Roof3D plan={plan} />}
        {(!cutaway || walking || touring) && <UpperFloors3D plan={plan} />}
        <OrbitControls makeDefault enabled={!walking && !touring} enableDamping maxPolarAngle={Math.PI / 2 - 0.02} />
        <CameraRig />
        <WalkRig />
        <TourRig />
      </Canvas>
      <div className="viewer-views" role="toolbar" aria-label="Camera views">
        {(readOnly ? CAMERA_VIEWS.filter((v) => SHARED_VIEWS.includes(v.id)) : CAMERA_VIEWS).map((v) => (
          <button
            key={v.id}
            className={!walking && !touring && currentView === v.id ? 'on' : ''}
            title={v.title}
            disabled={v.id === 'focus' && !selection}
            onClick={() => requestView(v.id)}
          >
            {v.label}
          </button>
        ))}
        {readOnly && upperButton}
        {!readOnly && (
          <>
            <button
              className={walking ? 'on' : ''}
              aria-pressed={walking}
              title="Walk through the plan in first person"
              onClick={() => (walking ? stopWalk() : startWalk(plan))}
            >
              Walk
            </button>
            <button
              className={touring ? 'on' : ''}
              aria-pressed={touring}
              disabled={geometry.rooms.length === 0}
              title="Automatic tour: the camera walks through every room by itself"
              onClick={() => (touring ? requestView('overview') : startTour())}
            >
              Tour
            </button>
          </>
        )}
      </div>
      {walking && <WalkOverlay />}
      {touring && <TourOverlay />}
      <div className="viewer-overlay">
        {!readOnly && (
          <button
            className={plan.settings.showRoof ? 'on' : ''}
            onClick={() => apply((p) => updateSettings(p, { showRoof: !p.settings.showRoof }))}
          >
            Roof
          </button>
        )}
        {!readOnly && (
          <button className={cutaway ? 'on' : ''} onClick={toggleCutaway} title="Cut the walls at 1.2 m to see floors and furniture">
            Cutaway
          </button>
        )}
        {!readOnly && upperButton}
        {!readOnly && (
          <button className={realistic ? 'on' : ''} onClick={toggleRealistic} title="Use realistic 3D models for furniture">
            Realistic
          </button>
        )}
      </div>
      {!readOnly && (
        <div className="gpu-panel">
          <label className="gpu-pick" title={renderer ? `Drawing with: ${renderer}` : 'The browser does not say which GPU it uses'}>
            <span className="sr-only">Graphics processor</span>
            <select
              aria-label="Graphics processor"
              value={gpu}
              onChange={(e) => {
                if (!isGpuPreference(e.target.value)) return;
                saveGpuPreference(e.target.value);
                setGpu(e.target.value);
              }}
            >
              {GPU_OPTIONS.map((o) => (
                <option key={o.id} value={o.id}>{o.label}</option>
              ))}
            </select>
          </label>
          {renderer && (
            <span className="gpu-name" data-testid="active-gpu">
              {renderer}
            </span>
          )}
          {gpu === 'high-performance' && isIntegratedGpu(renderer) && (
            <span className="gpu-hint" role="note">
              Chrome still uses the integrated GPU. In Windows: Settings, System, Display, Graphics, add Chrome and choose High performance, then restart Chrome.
            </span>
          )}
        </div>
      )}
    </div>
  );
}
