import type { Room } from '../../geometry/rooms';
import { palette } from '../../ui/theme';
import { toScreen, type Viewport } from '../viewport';
import { points } from './svg';

interface Props {
  vp: Viewport;
  rooms: readonly Room[];
  names: Readonly<Record<string, string>>;
  selectedKey: string | null;
}

export function roomLabel(names: Readonly<Record<string, string>>, room: Room, index: number): string {
  return names[room.key] ?? `Room ${index + 1}`;
}

export function RoomsLayer({ vp, rooms, names, selectedKey }: Props) {
  return (
    <g>
      {rooms.map((room) => (
        <polygon
          key={room.key}
          points={points(vp, room.inner)}
          fill={room.key === selectedKey ? palette.roomSelected : palette.room}
        />
      ))}
      {rooms.map((room, i) => {
        const c = toScreen(vp, room.center);
        return (
          <g key={`label-${room.key}`} className="room-label" transform={`translate(${c.x} ${c.y})`}>
            <text textAnchor="middle" y={-2} className="room-name">
              {roomLabel(names, room, i)}
            </text>
            <text textAnchor="middle" y={14} className="room-area">
              {room.area.toFixed(2)} m²
            </text>
          </g>
        );
      })}
    </g>
  );
}
