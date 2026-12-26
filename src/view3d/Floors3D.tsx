import { useMemo } from 'react';
import type { Room } from '../geometry/rooms';
import { floorOf, type FloorFinish } from '../model/finishes';
import type { Plan } from '../model/types';
import { palette } from '../ui/theme';
import { selectOnClick } from './selectOnClick';
import { isPhotoId, photoMaps } from './materials/photo';
import { FINISH_ROUGHNESS, finishTexture } from './materials/textures';
import { slabTriangles } from './polygonSlab';
import { useTriangles } from './useTriangles';

const FLOOR_THICKNESS = 0.02;

interface FloorProps {
  room: Room;
  finish: FloorFinish;
  selected: boolean;
  onSelect: (key: string) => void;
}

function Floor({ room, finish, selected, onSelect }: FloorProps) {
  const triangles = useMemo(() => slabTriangles(room.inner, 0, FLOOR_THICKNESS), [room.inner]);
  const geometry = useTriangles(triangles);
  const photo = isPhotoId(finish) ? photoMaps(finish) : null;
  const map = isPhotoId(finish) ? photo?.map ?? null : finishTexture(finish);
  return (
    <mesh geometry={geometry} receiveShadow onClick={selectOnClick(() => onSelect(room.key))}>
      <meshStandardMaterial
        key={finish}
        map={map}
        normalMap={photo?.normalMap}
        roughnessMap={photo?.roughnessMap}
        color={map ? '#ffffff' : palette.floor}
        roughness={FINISH_ROUGHNESS[finish]}
        emissive={selected ? palette.accent : '#000000'}
        emissiveIntensity={selected ? 0.15 : 0}
      />
    </mesh>
  );
}

interface Props {
  plan: Plan;
  rooms: readonly Room[];
  selectedKey: string | null;
  onSelect: (key: string) => void;
}

/** One floor slab per room; click a floor to pick its finish. */
export function Floors3D({ plan, rooms, selectedKey, onSelect }: Props) {
  return (
    <group>
      {rooms.map((room) => (
        <Floor key={room.key} room={room} finish={floorOf(plan, room.key)} selected={room.key === selectedKey} onSelect={onSelect} />
      ))}
    </group>
  );
}
