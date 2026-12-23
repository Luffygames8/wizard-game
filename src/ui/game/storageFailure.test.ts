/** A life ending while the browser refuses to save (docs/STORAGE_SAFETY.md): the last saved moment is not deleted while its Legacy exists only in memory. */
import { afterAll, expect, it, vi } from 'vitest';

const data = new Map<string, string>(); let full = false;
(globalThis as { localStorage?: unknown }).localStorage = {
  getItem: (k: string) => data.get(k) ?? null,
  setItem: (k: string, v: string) => { if (full) throw new Error('QuotaExceededError'); data.set(k, v); },
  removeItem: (k: string) => void data.delete(k),
};
afterAll(() => { delete (globalThis as { localStorage?: unknown }).localStorage; vi.resetModules(); });

it('keeps the autosave on disk until the Legacy is stored; a healthy death still clears it', async () => {
  const { autosave, finishLife, setActiveSlot, getMeta, store } = await import('./engine');
  const { newRun, slotKey, META_KEY } = await import('../../core');
  const die = (seed: number) => { const s = newRun({ mode: 'custom', seed, class: 'wizard', race: 'human', startAge: 16 }, getMeta()); setActiveSlot('auto'); autosave(s); return s; };
  const end = (s: ReturnType<typeof die>) => { s.status = 'ended'; s.result = { kind: 'loss', cause: 'death', text: 'x', ageYears: 16, legacy: { total: 3, parts: {} } } as never; };

  const a = die(1); const disk = data.get(slotKey('auto'))!; full = true; end(a);
  expect(autosave(a)).toBe(false); finishLife(a);
  expect(data.get(slotKey('auto'))).toBe(disk); expect(store.held(META_KEY)).toBe(true);

  full = false; const b = die(2); end(b); autosave(b); finishLife(b);
  expect(data.has(slotKey('auto'))).toBe(false); expect(JSON.parse(data.get(META_KEY)!).recorded).toContain(b.runId);
});
