/**
 * Browser storage that says the truth about itself (docs/STORAGE_SAFETY.md). Stored keys and formats are the caller's: nothing here changes them.
 *   set / remove   strict: a browser that refuses throws, and what was stored is left exactly as it was (manual saves, imports, deletes).
 *   keep / discard never throw: what the browser refuses is held in memory, read back from there, and written when the browser accepts writes again
 *                  (autosave, meta, device notes), so the life stays playable and exportable for as long as the page is open.
 * With no usable storage at all, everything is held in memory for the page's lifetime; it is never written over real saves later, because those
 * were never read.
 */
import type { Storage } from './save';

export type StorageHealth = 'ok' | 'unavailable' | 'failing';
export interface Backend { getItem(k: string): string | null; setItem(k: string, v: string): void; removeItem(k: string): void }
export interface DurableStorage extends Storage {
  keep(k: string, v: string): boolean;
  discard(k: string): boolean;
  health(): StorageHealth;
  /** True when this key's current value exists only in this page's memory. */
  held(k: string): boolean;
  /** Try again to write what is held. True when storage is healthy afterwards. */
  retry(): boolean;
  subscribe(fn: () => void): () => void;
}

const PROBE = 'arcane-life:probe';

export function durableStorage(access: () => Backend | null | undefined): DurableStorage {
  let backend: Backend | null = null;
  const mem = new Map<string, string | null>();   // held values; null is a removal the browser has not accepted
  const cache = new Map<string, string | null>(); // last value seen in the browser, for when reading fails too
  let blocked = false;                            // the browser has just refused something that is not a held value (startup probe, a read)
  const unread = new Set<string>();               // keys never successfully read: what they hold is unknown, so nothing is written over them
  const listeners = new Set<() => void>();
  try { const b = access(); if (b) { b.getItem(PROBE); backend = b; } } catch { /* unavailable */ }

  const health = (): StorageHealth => (!backend ? 'unavailable' : mem.size || blocked ? 'failing' : 'ok');
  let last: StorageHealth;
  const changed = () => { const h = health(); if (h === last) return; last = h; queueMicrotask(() => listeners.forEach(f => f())); };

  const write = (k: string, v: string | null) => {
    if (unread.has(k)) throw new Error('This browser would not let the earlier data be read, so it is not being written over.');
    if (v === null) backend!.removeItem(k); else backend!.setItem(k, v);
    cache.set(k, v); mem.delete(k);
  };
  const probe = () => { try { backend!.setItem(PROBE, 'x'); backend!.removeItem(PROBE); return true; } catch { return false; } };
  /** After an operation got through: write what is held (what stays held keeps the state 'failing'). Only a successful WRITE shows that the browser
   *  accepts writes again: a removal does not, so it is followed by a probe. */
  const recover = (wrote: boolean) => {
    if (blocked && (wrote || probe())) blocked = false;
    for (const [k, v] of [...mem]) { try { write(k, v); if (v !== null) blocked = false; } catch { /* stays held */ } }
  };
  // a refused strict write changes nothing and is reported to its caller, so it says nothing about whether the life being played is saved
  const strict = (k: string, v: string | null) => {
    if (!backend) { if (v === null) mem.delete(k); else mem.set(k, v); return; }
    write(k, v); recover(v !== null); changed();
  };
  const lenient = (k: string, v: string | null) => {
    if (!backend) { if (v === null) mem.delete(k); else mem.set(k, v); return false; }
    try { write(k, v); } catch { mem.set(k, v); changed(); return false; }
    recover(v !== null); changed(); return true;
  };

  if (backend && !probe()) blocked = true;
  last = health();

  return {
    get(k) {
      if (mem.has(k)) return mem.get(k)!;
      if (!backend) return null;
      try { const v = backend.getItem(k); cache.set(k, v); unread.delete(k); return v; } catch {
        if (!cache.has(k)) unread.add(k);
        blocked = true; changed(); return cache.get(k) ?? null;
      }
    },
    set: (k, v) => strict(k, v),
    remove: k => strict(k, null),
    keep: (k, v) => lenient(k, v),
    discard: k => lenient(k, null),
    keys() {
      let stored: string[] = [];
      try { if (backend) stored = Object.keys(backend); } catch { stored = [...cache.keys()]; }
      const out = new Set(stored);
      for (const [k, v] of mem) if (v === null) out.delete(k); else out.add(k);
      return [...out];
    },
    health,
    held: k => mem.get(k) != null,
    retry() {
      if (!backend) return false;
      recover(false);
      changed(); return health() === 'ok';
    },
    subscribe(fn) { listeners.add(fn); return () => void listeners.delete(fn); },
  };
}
