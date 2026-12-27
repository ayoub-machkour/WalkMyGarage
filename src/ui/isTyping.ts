/** Input types that never take typed text or use the arrows themselves. */
const PLAIN_INPUTS = new Set(['checkbox', 'radio', 'button', 'submit', 'reset', 'file', 'color']);

/**
 * True when the key event comes from a field that needs the keyboard (text, number, select, range).
 * A checkbox that kept the focus after a click is not one: the shortcuts and arrows must still work.
 */
export function isTyping(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target instanceof HTMLInputElement) return !PLAIN_INPUTS.has(target.type);
  return target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable === true;
}
