/** Save-storage safety (docs/STORAGE_SAFETY.md): a browser that cannot save is never reported as having saved, and existing saves survive. */
import { afterEach, describe, expect, it } from 'vitest';
import { durableStorage, type Backend } from '../storage';
import { browserStorage, exportCode, importCode, loadRun, saveRun, serialize, slotKey, SAVE_VERSION } from '../save';
import { newRun } from '../run';
import { newMeta } from '../meta';
import { boot } from '../boot';

boot();
const life = (seed: number, name: string) => { const r = newRun({ mode: 'custom', seed, class: 'wizard', race: 'human', startAge: 16, name }, newMeta()); return r; };

/** A fake browser store with switches for each way it can fail. */
function fake(init: Record<string, string> = {}) {
  const data = new Map(Object.entries(init));
  const f = {
    data, readsFail: false, writesFail: false, room: Infinity,
    getItem(k: string) { if (f.readsFail) throw new Error('SecurityError'); return data.get(k) ?? null; },
    setItem(k: string, v: string) {
      const used = [...data].reduce((n, [key, x]) => n + (key === k ? 0 : x.length), 0);
      if (f.writesFail || used + v.length > f.room) throw Object.assign(new Error('The quota has been exceeded.'), { name: 'QuotaExceededError' });
      data.set(k, v);
    },
    removeItem(k: string) { if (f.writesFail && f.readsFail) throw new Error('SecurityError'); data.delete(k); },
  };
  return f satisfies Backend;
}
const tick = () => new Promise<void>(r => queueMicrotask(r));
afterEach(() => { delete (globalThis as { localStorage?: unknown }).localStorage; });

describe('healthy storage', () => {
  it('writes through, holds nothing and reports ok', () => {
    const b = fake(); const st = durableStorage(() => b);
    expect(st.health()).toBe('ok'); expect(st.keep('a', '1')).toBe(true); st.set('b', '2');
    expect([...b.data]).toEqual([['a', '1'], ['b', '2']]); expect(st.held('a')).toBe(false);
  });
});

describe('no usable storage at all', () => {
  for (const [name, access] of [
    ['reading the property throws', (): Backend => { throw new Error('SecurityError'); }],
    ['there is none', () => undefined],
    ['every read throws', () => { const b = fake(); b.readsFail = true; return b; }],
  ] as const) {
    it(`${name}: reports unavailable, keeps the life in memory and never claims it reached the browser`, () => {
      const st = durableStorage(access); const run = life(1, 'Temp');
      expect(st.health()).toBe('unavailable');
      expect(st.keep(slotKey('auto'), serialize(run))).toBe(false); expect(st.held(slotKey('auto'))).toBe(true);
      saveRun(st, '1', run); expect(st.held(slotKey('1'))).toBe(true);              // works for the session, marked as memory only
      expect(loadRun(st, '1')!.hero.name).toBe('Temp');
      expect(importCode(exportCode(loadRun(st, 'auto')!)).hero.name).toBe('Temp');  // the text export still works
      expect(st.retry()).toBe(false); expect(st.health()).toBe('unavailable');
    });
  }
  it('browserStorage with a blocked localStorage does not throw', () => {
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, get() { throw new Error('blocked'); } });
    expect(browserStorage().health()).toBe('unavailable');
  });
});

describe('storage that reads but will not write (full at startup)', () => {
  it('existing saves stay visible and intact, and the state is reported (the defect: they looked gone)', () => {
    const old = serialize(life(2, 'Old'));
    const b = fake({ [slotKey('1')]: old }); b.writesFail = true;
    (globalThis as { localStorage?: unknown }).localStorage = b;
    const st = browserStorage();
    expect(st.health()).toBe('failing'); expect(st.get(slotKey('1'))).toBe(old); expect(loadRun(st, '1')!.hero.name).toBe('Old');
    expect(b.data.get(slotKey('1'))).toBe(old);
  });
});

describe('writes that start failing during play', () => {
  it('a manual save throws and leaves the slot exactly as it was', () => {
    const b = fake(); const st = durableStorage(() => b); saveRun(st, '2', life(3, 'First'));
    const before = b.data.get(slotKey('2'))!; b.writesFail = true;
    expect(() => saveRun(st, '2', life(4, 'Second'))).toThrow();
    expect(st.get(slotKey('2'))).toBe(before); expect(st.held(slotKey('2'))).toBe(false); expect(st.health()).toBe('ok');   // reported to the caller; current play is not affected
  });
  it('an autosave is held, read back for the session, and written when room returns; old data survives until then', async () => {
    const b = fake(); const st = durableStorage(() => b); const run = life(5, 'Mid'); const seen: string[] = [];
    st.subscribe(() => seen.push(st.health()));
    expect(st.keep(slotKey('auto'), serialize(run))).toBe(true); const disk = b.data.get(slotKey('auto'))!;
    b.writesFail = true; run.gold += 50;
    expect(st.keep(slotKey('auto'), serialize(run))).toBe(false); await tick();
    expect(b.data.get(slotKey('auto'))).toBe(disk);
    expect(loadRun(st, 'auto')!.gold).toBe(run.gold); expect(st.held(slotKey('auto'))).toBe(true);
    b.writesFail = false; expect(st.retry()).toBe(true); await tick();
    expect(loadRun(st, 'auto')!.gold).toBe(run.gold); expect(b.data.get(slotKey('auto'))).toBe(st.get(slotKey('auto')));
    expect(st.held(slotKey('auto'))).toBe(false); expect(seen).toEqual(['failing', 'ok']);
  });
  it('a small write getting through does not count as recovery while a life still does not fit', () => {
    const b = fake(); const st = durableStorage(() => b); b.room = 100;
    expect(st.keep(slotKey('auto'), 'x'.repeat(500))).toBe(false);
    expect(st.keep('note', 'auto')).toBe(true); expect(st.health()).toBe('failing'); expect(st.held(slotKey('auto'))).toBe(true);
    b.room = Infinity; st.keep('note', 'auto'); expect(st.health()).toBe('ok'); expect(b.data.get(slotKey('auto'))!.length).toBe(500);
  });
  it('once the held life fits, the state is ok again even with little room left (audit: it stayed failing for good)', () => {
    const b = fake({ old: 'o'.repeat(600) }); const st = durableStorage(() => b); b.room = 1200;
    expect(st.keep(slotKey('auto'), 'x'.repeat(700))).toBe(false); expect(st.health()).toBe('failing');
    st.remove('old'); expect(st.health()).toBe('ok'); expect(st.held(slotKey('auto'))).toBe(false);
    expect(st.keep(slotKey('auto'), 'y'.repeat(700))).toBe(true); expect(st.health()).toBe('ok');
  });
  it('a refused manual save does not claim that current play is unsaved', () => {
    const b = fake(); const st = durableStorage(() => b); b.room = 900;
    st.keep(slotKey('auto'), 'x'.repeat(500)); expect(() => st.set(slotKey('2'), 'x'.repeat(500))).toThrow();
    expect(st.health()).toBe('ok'); expect(st.get(slotKey('2'))).toBeNull(); expect(st.keep(slotKey('auto'), 'y'.repeat(500))).toBe(true);
  });
  it('a key that could never be read is not written over', () => {
    const b = fake({ meta: 'REAL' }); const st = durableStorage(() => b);
    b.readsFail = true; expect(st.get('meta')).toBeNull(); b.readsFail = false;
    expect(st.keep('meta', 'FRESH')).toBe(false); expect(() => st.set('meta', 'FRESH')).toThrow();
    st.keep('other', '1'); expect(b.data.get('meta')).toBe('REAL'); expect(st.health()).toBe('failing');
  });
  it('deleting something while writes are refused is not taken as recovery', () => {
    const b = fake({ a: '1' }); b.writesFail = true; const st = durableStorage(() => b);
    st.remove('a'); expect(b.data.has('a')).toBe(false); expect(st.health()).toBe('failing');
    b.writesFail = false; expect(st.retry()).toBe(true);
  });
  it('storage revoked entirely: the last value seen is still readable and new ones are held', () => {
    const b = fake(); const st = durableStorage(() => b); st.set('a', '1'); b.readsFail = b.writesFail = true;
    expect(st.get('a')).toBe('1'); expect(st.keep('a', '2')).toBe(false); expect(st.get('a')).toBe('2'); expect(st.health()).toBe('failing');
    expect(() => st.remove('a')).toThrow(); expect(st.discard('a')).toBe(false); expect(st.get('a')).toBeNull();
  });
  it('a removal the browser refused is applied when it accepts writes again', () => {
    const b = fake({ a: '1' }); const st = durableStorage(() => b); b.readsFail = b.writesFail = true;
    st.discard('a'); b.readsFail = b.writesFail = false; expect(st.retry()).toBe(true); expect(b.data.has('a')).toBe(false);
  });
});

it('the save format and version are unchanged', () => {
  const b = fake(); const st = durableStorage(() => b); const run = life(6, 'Format'); st.keep(slotKey('auto'), serialize(run, 0));
  expect(SAVE_VERSION).toBe(13); expect(slotKey('auto')).toBe('arcane-life:run:v2:auto'); expect(b.data.get(slotKey('auto'))).toBe(serialize(run, 0));
});
