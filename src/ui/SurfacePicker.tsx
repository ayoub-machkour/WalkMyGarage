import { useId } from 'react';
import { isMaterialId, MATERIALS, surfaceColor, type Surface } from '../model/materials';

const GROUPS = [...new Set(MATERIALS.map((m) => m.group))];
const DEFAULT = 'default';

interface Props {
  /** The element's own surface; null or undefined means it follows `fallback`. */
  value: Surface | null | undefined;
  /** What the element shows without a surface of its own. */
  fallback: Surface;
  /** Name of the "no own surface" option, e.g. "Same as all walls"; omit to offer no such option. */
  defaultLabel?: string;
  onChange: (surface: Surface | null) => void;
}

/** Material list plus a colour tint, for any wall, opening or object. */
export function SurfacePicker({ value, fallback, defaultLabel, onChange }: Props) {
  const id = useId();
  const shown = value ?? fallback;
  const pick = (material: string) => {
    if (material === DEFAULT) return onChange(null);
    if (isMaterialId(material)) onChange({ material, color: null });
  };
  return (
    <div className="surface-picker">
      <label className="field" htmlFor={`${id}-m`}>
        <span className="field-label">Material</span>
        <select id={`${id}-m`} value={value?.material ?? DEFAULT} onChange={(e) => pick(e.target.value)}>
          {defaultLabel && <option value={DEFAULT}>{defaultLabel}</option>}
          {GROUPS.map((group) => (
            <optgroup key={group} label={group}>
              {MATERIALS.filter((m) => m.group === group).map((m) => (
                <option key={m.id} value={m.id}>{m.label}</option>
              ))}
            </optgroup>
          ))}
        </select>
      </label>
      <label className="field" htmlFor={`${id}-c`}>
        <span className="field-label">Colour</span>
        <span className="color-row">
          <input
            id={`${id}-c`}
            type="color"
            value={surfaceColor(shown)}
            onChange={(e) => onChange({ material: shown.material, color: e.target.value })}
          />
          {value?.color && (
            <button className="link" onClick={() => onChange({ material: value.material, color: null })}>
              Natural colour
            </button>
          )}
        </span>
      </label>
    </div>
  );
}
