import { useEditorStore } from '../editor2d/editorStore';
import { DEFAULT_UNDERLAY_SCALE, setUnderlay } from '../model/underlay';
import { usePlanStore } from '../store/planStore';
import { imageSize, readFileAsDataUrl } from './fileIO';

/** Load an image file as the plan underlay and frame it on screen. */
export async function importUnderlay(file: File) {
  const src = await readFileAsDataUrl(file);
  const { width, height } = await imageSize(src);
  usePlanStore.getState().apply((p) =>
    setUnderlay(p, { src, widthPx: width, heightPx: height, x: 0, y: 0, scale: DEFAULT_UNDERLAY_SCALE, opacity: 0.5, visible: true }),
  );
  const editor = useEditorStore.getState();
  editor.patch({ fitNonce: editor.fitNonce + 1 });
}

/** Open the file picker for an underlay image. */
export function pickUnderlayImage() {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = 'image/*';
  input.onchange = () => {
    const file = input.files?.[0];
    if (file) void importUnderlay(file);
  };
  input.click();
}
