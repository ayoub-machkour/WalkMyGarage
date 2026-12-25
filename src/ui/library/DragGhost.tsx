import { catalogEntry } from '../../catalog/catalog';
import { useEditorStore } from '../../editor2d/editorStore';

/** Floating label that follows the pointer during a library drag. */
export function DragGhost() {
  const dragging = useEditorStore((s) => s.dragging);
  if (!dragging) return null;
  return (
    <div className="drag-ghost" style={{ left: dragging.x, top: dragging.y }}>
      {catalogEntry(dragging.type)?.name ?? dragging.type}
    </div>
  );
}
