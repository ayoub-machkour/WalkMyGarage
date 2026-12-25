import { useMemo } from 'react';
import type { Room } from '../geometry/rooms';
import { palette } from '../ui/theme';
import { slabTriangles } from './polygonSlab';
import { useTriangles } from './useTriangles';

const FLOOR_THICKNESS = 0.02;

function Floor({ room, selected }: { room: Room; selected: boolean }) {
  const triangles = useMemo(() => slabTriangles(room.inner, 0, FLOOR_THICKNESS), [room.inner]);
  const geometry = useTriangles(triangles);
  return (
    <mesh geometry={geometry} receiveShadow>
      <meshStandardMaterial color={selected ? palette.roomSelected : palette.floor} roughness={0.75} />
    </mesh>
  );
}

export function Floors3D({ rooms, selectedKey }: { rooms: readonly Room[]; selectedKey: string | null }) {
  return (
    <group>
      {rooms.map((room) => (
        <Floor key={room.key} room={room} selected={room.key === selectedKey} />
      ))}
    </group>
  );
}
