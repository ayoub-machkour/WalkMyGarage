import { describe, expect, it } from 'vitest';
import { isTyping } from './isTyping';

const input = (type: string) => Object.assign(document.createElement('input'), { type });

describe('isTyping', () => {
  it('keeps the keyboard for text fields, selects and ranges', () => {
    expect(isTyping(input('text'))).toBe(true);
    expect(isTyping(input('number'))).toBe(true);
    expect(isTyping(input('range'))).toBe(true);
    expect(isTyping(document.createElement('select'))).toBe(true);
    expect(isTyping(document.createElement('textarea'))).toBe(true);
  });

  it('lets the shortcuts through after a checkbox, radio or button kept the focus', () => {
    expect(isTyping(input('checkbox'))).toBe(false);
    expect(isTyping(input('radio'))).toBe(false);
    expect(isTyping(document.createElement('button'))).toBe(false);
    expect(isTyping(document.body)).toBe(false);
    expect(isTyping(null)).toBe(false);
  });
});
