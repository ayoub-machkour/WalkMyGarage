import { SET_STYLES, type SetStyle } from '../../geometry/furnish';
import { NumberField } from '../NumberField';
import { useFurnishStore } from './furnishStore';

/** Set style, how many sets and the walkway width. */
export function FurnishControls() {
  const options = useFurnishStore((s) => s.options);
  const set = useFurnishStore((s) => s.set);
  return (
    <>
      <label className="field">
        <span className="field-label">Set</span>
        <select value={options.style} onChange={(e) => set({ style: e.target.value as SetStyle })} aria-label="Table set">
          {SET_STYLES.map((s) => (
            <option key={s.id} value={s.id}>{s.label}</option>
          ))}
        </select>
      </label>
      <NumberField
        label="How many (0 = fill)"
        unit=""
        digits={0}
        min={0}
        max={200}
        value={options.count ?? 0}
        onCommit={(v) => set({ count: v > 0 ? v : null })}
      />
      <NumberField label="Walkway" min={0.6} max={3} value={options.aisle} onCommit={(aisle) => set({ aisle })} />
    </>
  );
}

/** Plain-language result of a furnish action. */
export function furnishMessage(sets: number): string {
  if (sets === 0) return 'No table set fits here with that walkway. Try a smaller set, a narrower walkway or a bigger area.';
  return `Added ${sets} table ${sets === 1 ? 'set' : 'sets'}.`;
}
