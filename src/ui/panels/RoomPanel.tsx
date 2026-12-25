import { useMemo } from 'react';
import { findRooms } from '../../geometry/rooms';
import { FLOOR_FINISHES, floorOf, setRoomFloor, type FloorFinish } from '../../model/finishes';
import { furnishArea } from '../../geometry/furnish';
import { addItems } from '../../model/items';
import { renameRoom } from '../../model/settings';
import { useEditorStore } from '../../editor2d/editorStore';
import { FurnishControls, furnishMessage } from '../furnish/FurnishControls';
import { useFurnishStore } from '../furnish/furnishStore';
import { usePlanStore } from '../../store/planStore';
import { roomLabel } from '../../editor2d/layers/RoomsLayer';
import { Section } from './Section';

export function RoomPanel({ roomKey }: { roomKey: string }) {
  const plan = usePlanStore((s) => s.plan);
  const apply = usePlanStore((s) => s.apply);
  const rooms = useMemo(() => findRooms(plan), [plan]);
  const index = rooms.findIndex((r) => r.key === roomKey);
  const room = rooms[index];
  if (!room) return null;
  const perimeter = room.inner.reduce((sum, p, i) => {
    const q = room.inner[(i + 1) % room.inner.length]!;
    return sum + Math.hypot(q.x - p.x, q.y - p.y);
  }, 0);
  return (
    <Section title="Room">
      <label className="field">
        <span className="field-label">Name</span>
        <input
          key={roomKey}
          className="text-input"
          defaultValue={roomLabel(plan.roomNames, room, index)}
          onBlur={(e) => apply((p) => renameRoom(p, roomKey, e.target.value))}
          onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
        />
      </label>
      <label className="field">
        <span className="field-label">Floor</span>
        <select value={floorOf(plan, roomKey)} onChange={(e) => apply((p) => setRoomFloor(p, roomKey, e.target.value as FloorFinish))}>
          {FLOOR_FINISHES.map((f) => (
            <option key={f.id} value={f.id}>{f.label}</option>
          ))}
        </select>
      </label>
      <div className="field-group-title">Tables and chairs</div>
      <FurnishControls />
      <button
        className="btn"
        onClick={() => {
          const items = furnishArea(plan, room.inner, useFurnishStore.getState().options);
          apply((p) => addItems(p, items));
          useEditorStore.getState().patch({ notice: furnishMessage(items.filter((i) => i.type.startsWith('table')).length) });
        }}
      >
        Fill this room
      </button>
      <dl className="stats">
        <dt>Floor area</dt>
        <dd>{room.area.toFixed(2)} m²</dd>
        <dt>Perimeter</dt>
        <dd>{perimeter.toFixed(2)} m</dd>
      </dl>
    </Section>
  );
}
