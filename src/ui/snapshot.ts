import { download, safeFilename } from './fileIO';

/** Views register how to render themselves as a PNG data URL. */
const sources: Partial<Record<'2d' | '3d', () => Promise<string>>> = {};

export function registerSnapshotSource(view: '2d' | '3d', render: (() => Promise<string>) | null) {
  if (render) sources[view] = render;
  else delete sources[view];
}

export async function saveSnapshot(view: '2d' | '3d', planName: string) {
  const render = sources[view];
  if (!render) return;
  const url = await render();
  const blob = await (await fetch(url)).blob();
  download(`${safeFilename(planName)}-${view}.png`, blob);
}
