import { useEffect, useRef, type PointerEvent as ReactPointerEvent, type RefObject } from 'react';
import { useEditorStore } from './editorStore';
import { pinch } from './gestures';
import type { PointerInput, ToolHandler } from './tools';
import { pan, toPlan, zoomAt } from './viewport';

const PICK_PX = 9;
const TOUCH_PICK_PX = 18;
/** How long a first finger waits to see whether a second one joins (pinch). */
const TOUCH_DELAY_MS = 90;

type Pt = { x: number; y: number };
type Ev = ReactPointerEvent<SVGSVGElement>;

/**
 * Routes pointer input to the active tool, plus navigation that works with any
 * tool: wheel zoom, middle-button or Space+drag pan, and two-finger pan/pinch.
 */
export function usePointerRouting(svgRef: RefObject<SVGSVGElement | null>, handler: ToolHandler) {
  const pointers = useRef(new Map<number, Pt>());
  const panFrom = useRef<Pt | null>(null);
  const spaceDown = useRef(false);
  /** True while a two-finger gesture runs, and until every finger lifts. */
  const gesturing = useRef(false);
  const pending = useRef<{ input: PointerInput; timer: ReturnType<typeof setTimeout> } | null>(null);

  const local = (e: { clientX: number; clientY: number }): Pt => {
    const rect = svgRef.current!.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };
  const toInput = (e: Ev): PointerInput => {
    const vp = useEditorStore.getState().viewport;
    const px = e.pointerType === 'touch' ? TOUCH_PICK_PX : PICK_PX;
    return { point: toPlan(vp, local(e)), radius: px / vp.scale, free: e.shiftKey, button: e.button };
  };
  const flushPending = () => {
    if (!pending.current) return;
    clearTimeout(pending.current.timer);
    handler.onDown?.(pending.current.input);
    pending.current = null;
  };

  useEffect(() => {
    const el = svgRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const state = useEditorStore.getState();
      state.patch({ viewport: zoomAt(state.viewport, local(e), Math.exp(-e.deltaY * 0.0015)) });
    };
    const keyDown = (e: KeyboardEvent) => e.key === ' ' && (spaceDown.current = true);
    const keyUp = (e: KeyboardEvent) => e.key === ' ' && (spaceDown.current = false);
    el.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('keydown', keyDown);
    window.addEventListener('keyup', keyUp);
    return () => {
      el.removeEventListener('wheel', onWheel);
      window.removeEventListener('keydown', keyDown);
      window.removeEventListener('keyup', keyUp);
    };
  // `local` only reads svgRef, so the listener never needs re-binding.
  }, [svgRef]);

  const onPointerDown = (e: Ev) => {
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Pointer already gone (cancelled by the browser): keep routing without capture.
    }
    pointers.current.set(e.pointerId, local(e));
    if (pointers.current.size === 2) {
      // Second finger: this is navigation, not editing.
      if (pending.current) clearTimeout(pending.current.timer);
      else handler.onInterrupt?.();
      pending.current = null;
      gesturing.current = true;
      return;
    }
    if (gesturing.current || pointers.current.size > 2) return;
    if (e.button === 1 || (e.button === 0 && spaceDown.current)) {
      panFrom.current = local(e);
      return;
    }
    const input = toInput(e);
    if (e.pointerType === 'touch') {
      pending.current = { input, timer: setTimeout(flushPending, TOUCH_DELAY_MS) };
    } else {
      handler.onDown?.(input);
    }
  };

  const onPointerMove = (e: Ev) => {
    const prev = pointers.current.get(e.pointerId);
    const now = local(e);
    if (prev) pointers.current.set(e.pointerId, now);
    if (gesturing.current) {
      if (prev && pointers.current.size === 2) {
        const ids = [...pointers.current.keys()];
        const other = pointers.current.get(ids.find((id) => id !== e.pointerId)!)!;
        const state = useEditorStore.getState();
        state.patch({ viewport: pinch(state.viewport, [prev, other], [now, other]) });
      }
      return;
    }
    if (panFrom.current) {
      const state = useEditorStore.getState();
      state.patch({ viewport: pan(state.viewport, now.x - panFrom.current.x, now.y - panFrom.current.y) });
      panFrom.current = now;
      return;
    }
    if (pending.current && prev && Math.hypot(now.x - prev.x, now.y - prev.y) > 0) flushPending();
    handler.onMove?.(toInput(e));
  };

  const onPointerUp = (e: Ev) => {
    pointers.current.delete(e.pointerId);
    if (gesturing.current) {
      if (pointers.current.size === 0) gesturing.current = false;
      return;
    }
    if (panFrom.current) {
      panFrom.current = null;
      return;
    }
    flushPending();
    handler.onUp?.(toInput(e));
  };

  const onPointerCancel = (e: Ev) => {
    pointers.current.delete(e.pointerId);
    if (pending.current) clearTimeout(pending.current.timer);
    pending.current = null;
    if (pointers.current.size === 0) gesturing.current = false;
    handler.onInterrupt?.();
  };

  return { onPointerDown, onPointerMove, onPointerUp, onPointerCancel };
}
