import { useEffect, useRef, useState } from 'react';
import type { Vec2 } from '../model/types';
import { arrowDirection, stepValue } from '../ui/stepValue';
import { parseLength } from './typedInput';

interface Props {
  at: Vec2;
  initial: number;
  label?: string;
  onCommit: (value: number) => void;
  onCancel: () => void;
}

/** Floating numeric input placed over the canvas (dimension edit, calibration). Arrows step by 1 cm (10 cm with Shift). */
export function InlineInput({ at, initial, label, onCommit, onCancel }: Props) {
  const [text, setText] = useState(initial.toFixed(2));
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    ref.current?.focus();
    ref.current?.select();
  }, []);
  const commit = () => {
    const value = parseLength(text);
    if (value === null) onCancel();
    else onCommit(value);
  };
  return (
    <div className="inline-input" style={{ left: at.x, top: at.y }}>
      {label && <span>{label}</span>}
      <input
        ref={ref}
        aria-label={label ?? 'Length in metres'}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          e.stopPropagation();
          const direction = arrowDirection(e.key);
          if (direction) {
            e.preventDefault();
            setText(stepValue(parseLength(text) ?? initial, direction, 2, e.shiftKey, 0).toFixed(2));
          }
          if (e.key === 'Enter') commit();
          if (e.key === 'Escape') onCancel();
        }}
        onBlur={onCancel}
      />
      <span>m</span>
    </div>
  );
}
