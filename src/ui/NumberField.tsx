import { useEffect, useId, useRef, useState } from 'react';
import { arrowDirection, stepValue } from './stepValue';

interface Props {
  label: string;
  value: number;
  onCommit: (value: number) => void;
  unit?: string;
  min?: number;
  max?: number;
  digits?: number;
  /** Focus and select the value when the field appears. */
  autoFocus?: boolean;
  disabled?: boolean;
}

/**
 * Numeric input that commits on Enter or blur (accepts "," as decimal separator).
 * Arrow Up / Down change the value by one unit of the last digit (ten with Shift) and apply it at once.
 */
export function NumberField({ label, value, onCommit, unit = 'm', min, max, digits = 2, autoFocus = false, disabled = false }: Props) {
  const id = useId();
  const [text, setText] = useState(value.toFixed(digits));
  const [focused, setFocused] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (!autoFocus) return;
    input.current?.focus();
    input.current?.select();
  }, [autoFocus]);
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
          ref={input}
          id={id}
          type="text"
          disabled={disabled}
          inputMode="decimal"
          value={text}
          onFocus={() => setFocused(true)}
          onChange={(e) => setText(e.target.value)}
          onBlur={() => {
            setFocused(false);
            commit();
          }}
          onKeyDown={(e) => {
            const direction = arrowDirection(e.key);
            if (direction) {
              e.preventDefault();
              const typed = Number(text.replace(',', '.'));
              const next = stepValue(Number.isFinite(typed) ? typed : value, direction, digits, e.shiftKey, min, max);
              setText(next.toFixed(digits));
              if (Math.abs(next - value) > 1e-9) onCommit(next);
              return;
            }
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
