import { useEffect, useId, useState } from 'react';

interface Props {
  label: string;
  value: number;
  onCommit: (value: number) => void;
  unit?: string;
  step?: number;
  min?: number;
  max?: number;
  digits?: number;
}

/** Numeric input that commits on Enter or blur (accepts "," as decimal separator). */
export function NumberField({ label, value, onCommit, unit = 'm', step = 0.01, min, max, digits = 2 }: Props) {
  const id = useId();
  const [text, setText] = useState(value.toFixed(digits));
  const [focused, setFocused] = useState(false);
  useEffect(() => {
    if (!focused) setText(value.toFixed(digits));
  }, [value, focused, digits]);

  const commit = () => {
    const parsed = Number(text.replace(',', '.'));
    if (!Number.isFinite(parsed)) return setText(value.toFixed(digits));
    const clamped = Math.min(max ?? Infinity, Math.max(min ?? -Infinity, parsed));
    if (Math.abs(clamped - value) > 1e-9) onCommit(clamped);
    setText(clamped.toFixed(digits));
  };

  return (
    <label className="field" htmlFor={id}>
      <span className="field-label">{label}</span>
      <span className="field-input">
        <input
          id={id}
          type="text"
          inputMode="decimal"
          value={text}
          step={step}
          onFocus={() => setFocused(true)}
          onChange={(e) => setText(e.target.value)}
          onBlur={() => {
            setFocused(false);
            commit();
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
            if (e.key === 'Escape') {
              setText(value.toFixed(digits));
              setFocused(false);
            }
          }}
        />
        {unit && <span className="field-unit">{unit}</span>}
      </span>
    </label>
  );
}
