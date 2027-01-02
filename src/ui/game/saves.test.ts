/**
 * Save slots as the interface uses them: slot descriptions from real engine data, which slot Continue picks, safe import and export, and
 * corrupt or old saves. The active-slot behaviour of autosave (engine.ts) is tested at the end against the real module.
 */
import { describe, it, expect } from 'vitest';
import { memoryStorage, newRun, saveRun, serialize, slotKey, exportCode, SAVE_VERSION, type RunState, type Slot } from '../../core';
import { metaFor } from '../../sim/sim';
import { boot } from '../../core/boot';
import { ACTIVE_KEY, MAX_IMPORT_CHARS, continueSlot, describeSlots, lifeLine, exportText, loadSlot, previewImport } from './saves';
import { autosave, getActiveSlot, loadChosen, saveToSlot, setActiveSlot, store, autoHoldsLife } from './engine';

boot();
const RAW = import.meta.glob('../../core/__tests__/saves/v11_*.json', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const life = (seed: number, name?: string): RunState => { const r = newRun({ mode: 'custom', seed, class: 'wizard', race: 'human', startAge: 16 }, metaFor('all')); if (name) r.hero.name = name; return r; };
const put = (st: ReturnType<typeof memoryStorage>, slot: Slot, s: RunState, at: number) => st.set(slotKey(slot), serialize(s, at));

describe('describing slots', () => {
  it('empty slots are empty; a saved life shows name, race, age, location and the in-game date from the save itself', () => {
    const st = memoryStorage(); const a = life(1, 'Ayla'); put(st, '2', a, 1000);
    const slots = describeSlots(st);
    expect(slots.map(x => x.state)).toEqual(['empty', 'empty', 'ok', 'empty']);
    const i = slots[2]; expect(i.name).toBe('Ayla'); expect(i.race).toBe('Human'); expect(i.ageYears).toBe(16); expect(i.when).toMatch(/\S/); expect(i.location).toMatch(/\S/);
    expect(i.savedAt).toBe(1000); expect(i.runId).toBe(a.runId);
  });
  it('a damaged slot is reported as damaged with a readable reason, and never throws', () => {
    const st = memoryStorage({ [slotKey('1')]: '{"format":"arcane-life","version":12,"run":{"hero":' , [slotKey('3')]: 'hello', [slotKey('auto')]: JSON.stringify({ format: 'arcane-life', version: SAVE_VERSION, savedAt: 1, run: { version: SAVE_VERSION, hero: { name: 5 }, clock: {} } }) });
    const slots = describeSlots(st);
    expect(slots.filter(x => x.state === 'damaged').map(x => x.slot).sort()).toEqual(['1', '3', 'auto']);
    for (const x of slots.filter(y => y.state === 'damaged')) expect(x.error).toMatch(/\S/);
  });
  it('a life that has ended is shown as ended and is never offered by Continue', () => {
    const st = memoryStorage(); const dead = life(2); dead.status = 'ended'; put(st, '1', dead, 5);
    expect(describeSlots(st)[1].state).toBe('ended'); expect(continueSlot(st)).toBeNull();
  });
  it('Continue picks the most recently written playable life, whichever slot holds it', () => {
    const st = memoryStorage(); put(st, 'auto', life(1, 'Old'), 100); put(st, '3', life(2, 'Newest'), 300); put(st, '1', life(3, 'Mid'), 200);
    expect(continueSlot(st)?.slot).toBe('3'); expect(continueSlot(st)?.name).toBe('Newest');
  });
  it('an older (v11) save lists and loads through the normal migrations', () => {
    const raw = Object.values(RAW)[0]; const st = memoryStorage({ [slotKey('2')]: raw });
    expect(JSON.parse(raw).version).toBeLessThan(SAVE_VERSION);
    const i = describeSlots(st)[2]; expect(i.state === 'ok' || i.state === 'ended').toBe(true); expect(i.name).toMatch(/\S/);
    expect(loadSlot(st, '2').version).toBe(SAVE_VERSION);
    expect(st.get(slotKey('2'))).toBe(raw);                      // reading never rewrites the stored save
  });
  it('loading an empty or damaged slot fails with a readable error and changes nothing', () => {
    const st = memoryStorage({ [slotKey('1')]: 'garbage' });
    expect(() => loadSlot(st, '1')).toThrow(/\S/); expect(() => loadSlot(st, '2')).toThrow(/empty/);
    expect(st.get(slotKey('1'))).toBe('garbage');
  });
});

describe('import is checked before anything is written', () => {
  it('accepts the raw export of a slot and the portable code, and previews who is in it', () => {
    const st = memoryStorage(); put(st, '1', life(4, 'Brin'), 10);
    const raw = exportText(st, '1')!;
    expect(previewImport(raw).info.name).toBe('Brin'); expect(previewImport(exportCode(life(5, 'Cael'))).info.name).toBe('Cael');
    expect(previewImport(`  \n${raw}\n `).info.name).toBe('Brin');
  });
  it('accepts an old-version save and migrates it', () => {
    const p = previewImport(Object.values(RAW).find(r => JSON.parse(r).run.status !== 'ended')!);
    expect(p.run.version).toBe(SAVE_VERSION);
  });
  it('refuses empty, malformed, truncated, wrong-format, future-version, damaged and ended input with a readable message', () => {
    const good = serialize(life(6)); const future = JSON.stringify({ ...JSON.parse(good), version: SAVE_VERSION + 5 });
    const hollow = JSON.stringify({ format: 'arcane-life', version: SAVE_VERSION, savedAt: 1, summary: {}, run: { version: SAVE_VERSION, hero: {}, clock: {} } });
    const dead = life(7); dead.status = 'ended';
    const bad = ['', '   ', 'not a save', '{', '{}', '[1,2]', 'null', good.slice(0, 200), '{"format":"other"}', 'AAAA====', future, hollow, serialize(dead), '\u0000\u0001'];
    for (const t of bad) { let msg = ''; try { previewImport(t); } catch (e) { msg = (e as Error).message; } expect(msg, JSON.stringify(t.slice(0, 30))).toMatch(/\S/); expect(msg).not.toMatch(/SyntaxError|undefined|\[object/); }
    expect(() => previewImport('x'.repeat(MAX_IMPORT_CHARS + 1))).toThrow(/too large/);
  });
  it('a failed or refused import never changes the store (previewing does not write at all)', () => {
    const st = memoryStorage(); put(st, '1', life(8, 'Keep'), 1); const before = JSON.stringify(st.keys().map(k => [k, st.get(k)]));
    for (const t of ['junk', '{', serialize(life(9)).slice(0, 100)]) { try { previewImport(t); } catch { /* expected */ } }
    previewImport(serialize(life(10)));
    expect(JSON.stringify(st.keys().map(k => [k, st.get(k)]))).toBe(before);
  });
  it('export then import round-trips the whole life', () => {
    const a = life(11, 'Round'); a.gold = 123;
    const st = memoryStorage(); saveRun(st, '3', a);
    expect(previewImport(exportText(st, '3')!).run.gold).toBe(123);
  });
  it('a damaged slot can still be exported as stored', () => {
    const st = memoryStorage({ [slotKey('1')]: 'half a save' }); expect(exportText(st, '1')).toBe('half a save'); expect(exportText(st, '2')).toBeNull();
  });
});

describe('autosave goes to the active slot only (engine)', () => {
  const clear = () => { for (const sl of ['auto', '1', '2', '3'] as Slot[]) store.remove(slotKey(sl)); store.remove(ACTIVE_KEY); setActiveSlot('auto'); };
  it('a new life writes the autosave; slots 1 to 3 are never written by autosave', () => {
    clear(); const a = life(20, 'Auto'); autosave(a);
    expect(describeSlots(store).map(x => x.state)).toEqual(['ok', 'empty', 'empty', 'empty']);
  });
  it('loading a slot makes it the active slot, and playing it leaves a different life in the autosave untouched', () => {
    clear(); const other = life(21, 'Other'); autosave(other);                         // the autosave holds Other
    const mine = life(22, 'Mine'); expect(saveToSlot(mine, '2')).toBeNull();            // a manual slot holds Mine
    const loaded = loadChosen('2'); expect(getActiveSlot()).toBe('2');
    loaded.gold += 7; autosave(loaded);
    const slots = describeSlots(store);
    expect(slots[0].name).toBe('Other');                                                // not overwritten
    expect(loadSlot(store, '2').gold).toBe(loaded.gold);                                // the loaded life keeps its own slot up to date
    expect(autoHoldsLife()).toBe(true);
  });
  it('a manual save is a copy: it does not change the active slot, and the other slots stay as they were', () => {
    clear(); const a = life(23, 'Solo'); autosave(a); saveToSlot(a, '1'); expect(getActiveSlot()).toBe('auto');
    a.gold += 5; autosave(a);
    expect(loadSlot(store, '1').gold).not.toBe(a.gold); expect(loadSlot(store, 'auto').gold).toBe(a.gold);
  });
  it('a life that ends clears the autosave; in a manual slot the ended state is written so the dead life cannot be continued', () => {
    clear(); const a = life(24); autosave(a); a.status = 'ended'; autosave(a);
    expect(describeSlots(store)[0].state).toBe('empty');
    clear(); const b = life(25); saveToSlot(b, '3'); setActiveSlot('3'); b.status = 'ended'; autosave(b);
    expect(describeSlots(store)[3].state).toBe('ended'); expect(continueSlot(store)).toBeNull();
  });
  it('a life with a grown apprentice stays reachable after it ends, so the apprentice can still be chosen', () => {
    clear(); const a = life(26); const n = Object.values(a.npcs).find(x => x.alive)!; n.mentor = 'hero'; n.young = false;
    autosave(a); a.status = 'ended'; autosave(a);
    expect(describeSlots(store)[0]).toMatchObject({ state: 'ended', heirs: true }); expect(continueSlot(store)?.slot).toBe('auto');
  });
  it('a successor replaces only the dead life\'s slot, never a different living life in the autosave', () => {
    clear(); const alice = life(30, 'Alice'); autosave(alice);
    const bob = life(31, 'Bob'); saveToSlot(bob, '1'); loadChosen('1'); bob.status = 'ended'; autosave(bob);
    const heir = life(32, 'Heir'); autosave(heir);                                   // App no longer resets the active slot for a successor
    const sl = describeSlots(store); expect(sl[0].name).toBe('Alice'); expect(sl[1].name).toBe('Heir');
  });
  it('Continue prefers the slot the life is playing in, so a hand-made checkpoint is not mistaken for it', () => {
    clear(); const a = life(33, 'Solo'); autosave(a); a.gold += 1; saveToSlot(a, '2');   // checkpoint is now the newest write
    expect(continueSlot(store)?.slot).toBe('auto');
  });
  it('an autosave that is damaged still counts as occupied (New life asks first)', () => { clear(); store.set(slotKey('auto'), 'broken'); expect(autoHoldsLife()).toBe(true); });
  it('save, reload from storage, and the life is identical', () => {
    clear(); const a = life(26, 'Same'); autosave(a);
    const r = loadChosen('auto'); expect(r.runId).toBe(a.runId); expect(r.hero.name).toBe('Same'); expect(JSON.stringify(r)).toBe(JSON.stringify(JSON.parse(serialize(a)).run));
  });
  it('saving to a full or blocked store reports an error and leaves the existing slot readable', () => {
    clear(); const a = life(27, 'Safe'); saveToSlot(a, '1');
    const orig = store.set; store.set = () => { throw new Error('quota'); };
    try { expect(saveToSlot(life(28), '1')).toMatch(/Could not save/); } finally { store.set = orig; }
    expect(describeSlots(store)[1].name).toBe('Safe');
  });
});

describe('a life with no calling', () => {
  it('leaves the calling out of its line', () => {
    expect(lifeLine({ name: 'Maren', race: 'Human', className: '', ageYears: 19 })).toBe('Maren, Human, age 19');
  });
});
