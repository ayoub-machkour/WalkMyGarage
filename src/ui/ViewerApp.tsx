import { lazy, Suspense, useEffect, useState } from 'react';
import { parsePlan } from '../model/serialize';
import { usePlanStore } from '../store/planStore';
import { useViewStore } from '../view3d/viewStore';

const Viewer3D = lazy(() => import('../view3d/Viewer3D').then((m) => ({ default: m.Viewer3D })));

/** The plan file that ships next to the page in a shared build. */
export const SHARED_PLAN = `${import.meta.env.BASE_URL}garage.json`;

/** True in a shared build (`vite build --mode share`): view only, no editor. */
export const isViewerBuild = (): boolean => import.meta.env.MODE === 'share';

/** Full-screen 3D view of one shared plan, made for a phone: look around, switch views, show the upper floors. */
export function ViewerApp() {
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading');
  const name = usePlanStore((s) => s.plan.name);
  const playing = useViewStore((s) => s.walking || s.touring);
  // A visitor always starts with the realistic look and no cutaway, whatever this browser remembered.
  useEffect(() => useViewStore.setState({ realistic: true, cutaway: false }), []);
  useEffect(() => {
    let cancelled = false;
    fetch(SHARED_PLAN)
      .then((r) => (r.ok ? r.text() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then((text) => {
        if (cancelled) return;
        usePlanStore.getState().load(parsePlan(text));
        setState('ready');
      })
      .catch(() => !cancelled && setState('failed'));
    return () => {
      cancelled = true;
    };
  }, []);

  if (state === 'failed') return <div className="viewer-message">This plan could not be loaded.</div>;
  if (state === 'loading') return <div className="viewer-message">Loading the garage…</div>;
  return (
    <div className={`viewer-app${playing ? ' playing' : ''}`}>
      <Suspense fallback={<div className="viewer-message">Loading 3D…</div>}>
        <Viewer3D readOnly />
      </Suspense>
      <div className="viewer-title">{name}</div>
      <div className="viewer-help">Drag to look around, pinch to zoom. Pick a view at the top.</div>
    </div>
  );
}
