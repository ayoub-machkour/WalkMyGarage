import { useMemo } from 'react';
import { findRooms } from '../../geometry/rooms';
import { renameRoom } from '../../model/settings';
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
      <dl className="stats">
        <dt>Floor area</dt>
        <dd>{room.area.toFixed(2)} m²</dd>
        <dt>Perimeter</dt>
        <dd>{perimeter.toFixed(2)} m</dd>
      </dl>
    </Section>
  );
}
