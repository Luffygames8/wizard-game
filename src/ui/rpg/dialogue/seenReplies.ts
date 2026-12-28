/**
 * Which answers the player has already read on this device. A reply read before, with nothing to report (no change listed, no success or
 * failure), is shown as a passing line instead of a page with a Continue button. A first reading always gets its page. Device preference
 * only: never part of a save, and it changes nothing in the game.
 */
export interface Reply { text: string; notes: string[]; tier?: string }
export const REPLIES_KEY = 'arcane.ui.replies';
const CAP = 3000;
type Store = Pick<Storage, 'getItem' | 'setItem'>;
const defaultStore = (): Store | null => { try { return globalThis.localStorage ?? null; } catch { return null; } };

const hash = (t: string) => { let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); return (h >>> 0).toString(36); };

export function replyMemory(store: Store | null = defaultStore()) {
  let list: string[] = [];
  try { const v: unknown = JSON.parse(store?.getItem(REPLIES_KEY) ?? '[]'); if (Array.isArray(v)) list = v.filter((x): x is string => typeof x === 'string'); } catch { /* start empty */ }
  const seen = new Set(list);
  return {
    /** True when this reply may pass without its page. Records it either way. */
    passes(event: string, r: Reply): boolean {
      if (r.notes.length || r.tier) return false;
      const k = hash(`${event}|${r.text}`);
      if (seen.has(k)) return true;
      seen.add(k); list = [...list, k].slice(-CAP);
      try { store?.setItem(REPLIES_KEY, JSON.stringify(list)); } catch { /* remembered for this visit only */ }
      return false;
    },
  };
}
