/**
 * Pad and keyboard focus for a plain page of controls (buttons, switches, sliders, tabs, a diagram of places): up/down move a visible focus ring
 * through the page's controls in reading order, A activates the focused one, left/right adjust a slider. It is what makes every control on a page
 * reachable without touching the screen. Pages with their own pad handling (a list with a cursor) do not use it.
 */
const SELECTOR = 'button:not([disabled]), [role="button"], [role="tab"], input:not([type="hidden"]):not([disabled]), textarea:not([disabled]), select:not([disabled]), summary, a[href]';
const visible = (e: HTMLElement) => !!(e.offsetWidth || e.offsetHeight || e.getClientRects().length) && getComputedStyle(e).visibility !== 'hidden';

export function focusables(root: HTMLElement): HTMLElement[] {
  return [...root.querySelectorAll<HTMLElement>(SELECTOR)].filter(e => visible(e) && !e.closest('[aria-hidden="true"]') && !(e instanceof HTMLInputElement && e.type === 'file'));
}
const ring = (el: HTMLElement | null) => {
  document.querySelectorAll('[data-padfocus]').forEach(x => x.removeAttribute('data-padfocus'));
  if (el) { el.setAttribute('data-padfocus', ''); el.addEventListener('blur', () => el.removeAttribute('data-padfocus'), { once: true }); }
};

/** Moves the focus ring one control up or down. Returns false when there is nothing to move to (the caller scrolls instead). */
export function moveFocus(root: HTMLElement, dir: 1 | -1): boolean {
  const list = focusables(root); if (!list.length) return false;
  const at = list.indexOf(document.activeElement as HTMLElement);
  const next = at < 0 ? (dir === 1 ? 0 : list.length - 1) : at + dir;
  if (next < 0 || next >= list.length) return false;
  const el = list[next]; el.focus({ preventScroll: true }); ring(el); el.scrollIntoView({ block: 'nearest' });
  return true;
}
/** A: activates the focused control (a slider does nothing). Returns true when something was activated. */
export function activateFocus(root: HTMLElement): boolean {
  const el = document.activeElement as HTMLElement | null;
  if (!el || !root.contains(el) || el === root) return false;
  if (el instanceof HTMLInputElement && el.type === 'range') return false;
  if (el instanceof HTMLTextAreaElement || (el instanceof HTMLInputElement && el.type === 'text')) return false;
  el.click(); return true;
}
/** Left/right on a focused slider: one step. Returns true when a slider took it. */
export function adjustFocus(root: HTMLElement, dir: 1 | -1): boolean {
  const el = document.activeElement;
  if (!(el instanceof HTMLInputElement) || el.type !== 'range' || !root.contains(el)) return false;
  const step = Number(el.step) || 1; const v = Math.min(Number(el.max), Math.max(Number(el.min), Number(el.value) + dir * step));
  const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!;
  set.call(el, String(v)); el.dispatchEvent(new Event('input', { bubbles: true })); return true;
}
