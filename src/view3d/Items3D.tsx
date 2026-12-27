import type { Id, Item } from "../model/types";
import { isCeilingPanel } from "../model/ceiling";
import { hasCrop } from "../model/crop";
import { holesIn } from "../model/cuts";
import { HoledBlock } from "./HoledBlock";
import { supportHeight } from "../model/platform";
import { CropClip } from "./CropClip";
import { depthSeparation } from "./depthSeparation";
import { itemModel } from "./furniture/models";
import { SurfaceOverride } from "./materials/SurfaceMaterial";
import { RealisticModel } from "./realistic/RealisticModel";
import { realisticModel } from "./realistic/registry";
import { selectOnClick } from "./selectOnClick";
import { useViewStore } from "./viewStore";

interface Props {
  items: readonly Item[];
  selected: ReadonlySet<Id>;
  onSelect: (id: Id, additive: boolean) => void;
  /** Ceiling panels hide in the bird's-eye views, like the roof, so the room below can be seen. */
  showCeilings?: boolean;
}

/** Every placed object; plan rotation is clockwise on screen, i.e. -yaw in world. */
export function Items3D({
  items,
  selected,
  onSelect,
  showCeilings = true,
}: Props) {
  const realistic = useViewStore((s) => s.realistic);
  return (
    <group>
      {items
        .filter((item) => showCeilings || !isCeilingPanel(item))
        .map((item) => {
          const sep = depthSeparation(item.id);
          return (
            <group
              key={item.id}
              position={[
                item.x,
                item.elevation + supportHeight(item, items) + sep.lift,
                item.y,
              ]}
              rotation={[0, -item.rotation, 0]}
              scale={sep.scale}
              onClick={selectOnClick((additive) => onSelect(item.id, additive))}
            >
              <SurfaceOverride.Provider value={item.surface ?? null}>
                {(() => {
                  const isSelected = selected.has(item.id);
                  const model = realistic ? realisticModel(item.type) : null;
                  const holes =
                    item.type === "block" ? holesIn(item, items) : [];
                  const shown = holes.length ? (
                    <HoledBlock item={item} holes={holes} hl={isSelected} />
                  ) : model ? (
                    <RealisticModel
                      model={model}
                      item={item}
                      selected={isSelected}
                      fallback={itemModel(item, false)}
                    />
                  ) : (
                    itemModel(item, isSelected)
                  );
                  return hasCrop(item) ? (
                    <CropClip item={item}>{shown}</CropClip>
                  ) : (
                    shown
                  );
                })()}
              </SurfaceOverride.Provider>
            </group>
          );
        })}
    </group>
  );
}
