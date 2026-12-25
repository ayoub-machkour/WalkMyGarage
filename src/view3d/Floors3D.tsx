import { useMemo } from 'react';
import type { Room } from '../geometry/rooms';
import { floorOf, type FloorFinish } from '../model/finishes';
import type { Plan } from '../model/types';
import { palette } from '../ui/theme';
import { FINISH_ROUGHNESS, finishTexture } from './materials/textures';
import { slabTriangles } from './polygonSlab';
import { useTriangles } from './useTriangles';

const FLOOR_THICKNESS = 0.02;

function Floor({ room, finish, selected }: { room: Room; finish: FloorFinish; selected: boolean }) {
  const triangles = useMemo(() => slabTriangles(room.inner, 0, FLOOR_THICKNESS), [room.inner]);
  const geometry = useTriangles(triangles);
  const map = finishTexture(finish);
  return (
    <mesh geometry={geometry} receiveShadow>
      <meshStandardMaterial
        map={map}
        color={map ? '#ffffff' : palette.floor}
        roughness={FINISH_ROUGHNESS[finish]}
        emissive={selected ? palette.accent : '#000000'}
        emissiveIntensity={selected ? 0.12 : 0}
      />
    </mesh>
  );
}

export function Floors3D({ plan, rooms, selectedKey }: { plan: Plan; rooms: readonly Room[]; selectedKey: string | null }) {
  return (
    <group>
      {rooms.map((room) => (
        <Floor key={room.key} room={room} finish={floorOf(plan, room.key)} selected={room.key === selectedKey} />
      ))}
    </group>
  );
}
