import type { Vec2 } from '../../model/types';

export interface PointerInput {
  /** Raw plan position under the pointer. */
  readonly point: Vec2;
  /** Pick / snap radius in metres for the current zoom. */
  readonly radius: number;
  /** Shift held: temporarily disable snapping. */
  readonly free: boolean;
  readonly button: number;
}

/** A 2D editor tool. Returning true from onKey marks the key as handled. */
export interface ToolHandler {
  onDown?(input: PointerInput): void;
  onMove?(input: PointerInput): void;
  onUp?(input: PointerInput): void;
  onKey?(event: KeyboardEvent): boolean;
  onCancel?(): void;
  /** Navigation took over mid-action (e.g. a second finger touched): end any drag. */
  onInterrupt?(): void;
}
