/**
 * One input path for pad-style navigation. While a menu or page is open it registers a handler; the on-screen D-pad/A/B/Start and the keyboard
 * then drive it (up/down move the cursor, A selects, B goes back) instead of the hero. With no handler the world gets the input as before.
 * Pure TypeScript: the key mapping and the stack are unit-tested without a browser.
 */
export type PadKey = 'n' | 's' | 'e' | 'w' | 'a' | 'b' | 'start';
export type PadHandler = (k: PadKey) => void;

const stack: PadHandler[] = [];
export const hasInputHandler = () => stack.length > 0;
export function pushInputHandler(h: PadHandler): () => void {
  stack.push(h);
  return () => { const i = stack.lastIndexOf(h); if (i >= 0) stack.splice(i, 1); };
}
/** Sends the key to the newest handler. Returns false when nothing is registered (the world should handle it). */
export function routeInput(k: PadKey): boolean {
  const h = stack[stack.length - 1]; if (!h) return false;
  h(k); return true;
}
export const resetInputHandlers = () => { stack.length = 0; };

const KEY_MAP: Record<string, PadKey> = {
  ArrowUp: 'n', w: 'n', W: 'n', ArrowDown: 's', s: 's', S: 's', ArrowLeft: 'w', a: 'w', A: 'w', ArrowRight: 'e', d: 'e', D: 'e',
  Enter: 'a', ' ': 'a', Escape: 'b', Backspace: 'b', x: 'b', X: 'b', m: 'start', M: 'start',
};
export const padKeyFor = (key: string): PadKey | undefined => KEY_MAP[key];

/** Window-level keyboard routing; acts only while a handler is registered. Returns the remover. */
export function installKeyRouting(): () => void {
  const onKey = (e: KeyboardEvent) => {
    // defaultPrevented: the world already consumed this very keypress (it may have just opened the menu: do not let the menu see it too)
    if (e.defaultPrevented || !hasInputHandler() || e.ctrlKey || e.metaKey || e.altKey) return;
    const tg = e.target as HTMLElement | null;
    const k = padKeyFor(e.key); if (!k) return;
    // typing fields keep their keys; a slider also gives up up/down and Back so the page can move on and leave
    if (tg && /^(INPUT|TEXTAREA|SELECT)$/.test(tg.tagName) && !((tg as HTMLInputElement).type === 'range' && (k === 'n' || k === 's' || k === 'b' || k === 'start') && e.key.length > 1 || (tg as HTMLInputElement).type === 'range' && (e.key === 'Escape'))) return;
    if (k === 'a' && tg?.closest?.('.rpg') && /^(BUTTON|SUMMARY|A)$/.test(tg.tagName)) return;   // a focused menu/page button handles its own Enter/Space
    e.preventDefault(); if (!e.repeat) routeInput(k);
  };
  window.addEventListener('keydown', onKey);
  return () => window.removeEventListener('keydown', onKey);
}
