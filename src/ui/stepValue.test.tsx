import { fireEvent, render, screen } from '@testing-library/react';
import { NumberField } from './NumberField';
import { arrowDirection, stepValue } from './stepValue';

describe('stepValue', () => {
  it('steps by one unit of the last digit, ten with Shift', () => {
    expect(stepValue(1.5, 1, 2, false)).toBe(1.51);
    expect(stepValue(1.5, -1, 2, true)).toBe(1.4);
    expect(stepValue(90, 1, 0, false)).toBe(91);
  });

  it('keeps the value inside its bounds and rounds float noise away', () => {
    expect(stepValue(0.005, -1, 2, true, 0)).toBe(0);
    expect(stepValue(0.1 + 0.2, 1, 2, false)).toBe(0.31);
  });

  it('maps only the vertical arrows', () => {
    expect(arrowDirection('ArrowUp')).toBe(1);
    expect(arrowDirection('ArrowDown')).toBe(-1);
    expect(arrowDirection('ArrowLeft')).toBeNull();
  });
});

describe('NumberField arrows', () => {
  it('applies each arrow press at once', () => {
    const onCommit = vi.fn();
    render(<NumberField label="Width" value={2} min={0} onCommit={onCommit} />);
    const input = screen.getByRole('textbox', { name: /Width/ });
    fireEvent.keyDown(input, { key: 'ArrowUp' });
    expect(onCommit).toHaveBeenLastCalledWith(2.01);
    fireEvent.keyDown(input, { key: 'ArrowDown', shiftKey: true });
    expect(onCommit).toHaveBeenLastCalledWith(1.91);
    expect(input).toHaveValue('1.91');
  });
});
