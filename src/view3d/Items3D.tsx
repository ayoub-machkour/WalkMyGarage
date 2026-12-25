import type { Id, Item } from '../model/types';
import { itemModel } from './furniture/models';
import { selectOnClick } from './selectOnClick';

interface Props {
  items: readonly Item[];
  selected: Id | null;
  onSelect: (id: Id) => void;
}

/** Every placed object; plan rotation is clockwise on screen, i.e. -yaw in world. */
export function Items3D({ items, selected, onSelect }: Props) {
  return (
    <group>
      {items.map((item) => (
        <group
          key={item.id}
          position={[item.x, item.elevation, item.y]}
          rotation={[0, -item.rotation, 0]}
          onClick={selectOnClick(() => onSelect(item.id))}
        >
          {itemModel(item, item.id === selected)}
        </group>
      ))}
    </group>
  );
}
