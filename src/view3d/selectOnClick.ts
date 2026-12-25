import type { ThreeEvent } from '@react-three/fiber';

/** Pointer travel (pixels) beyond which a press is an orbit drag, not a click. */
export const CLICK_SLOP_PX = 5;

export function isClick(downAt: { x: number; y: number } | null, e: { clientX: number; clientY: number }): boolean {
  return !!downAt && Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y) <= CLICK_SLOP_PX;
}

/**
 * Click handler for a 3D object: selects it unless the pointer was dragging the camera.
 * `additive` is true for a Shift-click (add to or remove from the selection).
 */
export function selectOnClick(select: (additive: boolean) => void) {
  return (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (e.delta <= CLICK_SLOP_PX) select(e.nativeEvent.shiftKey);
  };
}
