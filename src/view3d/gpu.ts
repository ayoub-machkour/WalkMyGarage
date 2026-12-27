/**
 * Which graphics processor draws the 3D view. A web page cannot pick a GPU by name: it can
 * only hint to the browser, which maps the hint to the discrete or the integrated chip.
 */
export type GpuPreference = 'high-performance' | 'default' | 'low-power';

export const GPU_OPTIONS: { id: GpuPreference; label: string }[] = [
  { id: 'high-performance', label: 'Fastest (dedicated GPU)' },
  { id: 'low-power', label: 'Power saving (integrated GPU)' },
  { id: 'default', label: 'Browser default' },
];

const KEY = 'walkmygarage.gpu';

export const isGpuPreference = (v: unknown): v is GpuPreference => GPU_OPTIONS.some((o) => o.id === v);

/** The saved choice; the dedicated GPU unless the user picked otherwise. */
export function loadGpuPreference(): GpuPreference {
  try {
    const value = localStorage.getItem(KEY);
    return isGpuPreference(value) ? value : 'high-performance';
  } catch {
    return 'high-performance';
  }
}

export function saveGpuPreference(pref: GpuPreference) {
  try {
    localStorage.setItem(KEY, pref);
  } catch {
    // Private mode: the choice still applies until the page closes.
  }
}

/** Name of the chip actually in use, e.g. "NVIDIA GeForce RTX 3060", or null if the browser hides it. */
export function rendererName(gl: WebGLRenderingContext | WebGL2RenderingContext): string | null {
  const info = gl.getExtension('WEBGL_debug_renderer_info');
  const raw = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : null;
  if (!raw) return null;
  // ANGLE wraps the name: "ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 Direct3D11 vs_5_0 ps_5_0, D3D11)".
  const angle = /^ANGLE \((?:[^,]*), ([^,(]+?)(?: Direct3D\d*.*)?(?:,|\))/.exec(raw);
  return (angle?.[1] ?? raw).trim();
}

/** Whether a renderer name is an integrated chip (so a laptop with a dedicated one is not using it). */
export const isIntegratedGpu = (name: string | null): boolean => !!name && /intel|uhd|iris|radeon\(tm\) graphics|vega \d+ graphics|apple/i.test(name) && !/nvidia|geforce|rtx|gtx|quadro/i.test(name);
