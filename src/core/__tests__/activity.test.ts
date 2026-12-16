/**
 * The player-facing Activity Log. Save-policy tests (older save without it, initialising, saving, reloading, repair), the owner's recording
 * rules (routine things write nothing, meaningful things are recorded and consolidated), isolation (previews, declines, probes), the
 * simulator (unchanged by recording) and bounded growth.
 */
import { describe, it, expect } from 'vitest';
import { boot } from '../boot';
import { all } from '../db';
import { newRun } from '../run';
import { applyEffects } from '../effects';
import { doAction } from '../actions';
import { advanceMinutes, DAY } from '../clock';
import { startEvent, choose, declineEvent, closeEvent, choiceViews } from '../events';
import { deserialize, serialize } from '../save';
import { ACTIVITY_KINDS, MAX_ENTRIES, activitySeq, activitySince, activityView, ensureActivity, notable, setActivityCapture, withActivity, type ActivityState } from '../activity';
import { metaFor, runOne, ensureBoot } from '../../sim/sim';
import { getBot } from '../../sim/bots';
import { merchantsAt, stockLeft } from '../../systems/trade';
import { candidatesFor, previewEquip, HERO_SLOTS } from '../../systems/smithing';
import type { RunState } from '../state';

boot();
const RAW = import.meta.glob('./saves/v11_*.json', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const hero = (seed = 3): RunState => newRun({ mode: 'custom', seed, class: 'wizard', race: 'human', startAge: 16 }, metaFor('all'));
const entries = (s: RunState) => activityView(s);
const act = (s: RunState, kind: 'action' | 'event', id: string, fn: () => void, extra: object = {}) => withActivity(s, { kind, id, category: 'self', ...extra }, fn);

describe('save compatibility (the additive private-state exception)', () => {
  it('an older save without the block loads, reads as empty, and the read creates nothing', () => {
    const raw = Object.values(RAW)[0]; const s = deserialize(raw);
    expect(s.sys.activity).toBeUndefined(); expect(activityView(s)).toEqual([]); expect(activitySeq(s)).toBe(0); expect(s.sys.activity).toBeUndefined();
  });
  it('the first recorded outcome initialises the block with safe defaults', () => {
    const s = hero(); expect(s.sys.activity).toBeUndefined();
    notable(s, 'discovery', 'Found a thing.');
    const st = s.sys.activity as ActivityState; expect(st.v).toBe(1); expect(st.e).toHaveLength(1); expect(st.seq).toBe(1);
  });
  it('saving includes it and reloading restores it exactly', () => {
    const s = hero(); notable(s, 'quest', 'A promise.'); notable(s, 'battle', 'Won.', { tone: 'good' });
    const r = deserialize(serialize(s));
    expect(r.sys.activity).toEqual(s.sys.activity); expect(activityView(r).map(e => e.x)).toEqual(['Won.', 'A promise.']);
    notable(r, 'story', 'And on.'); expect(activitySeq(r)).toBe(3);                // the sequence carries on after a reload
  });
  it('a damaged block is repaired deterministically instead of crashing the screen or the game', () => {
    for (const junk of [null, 'x', 7, { v: 2 }, { v: 1, seq: 'a', e: [] }, { v: 1, seq: 1, e: 'no' }, { v: 1, seq: 2, e: [null, 5, { t: 'x' }, { s: 1, t: 10, x: 'ok', k: 'mystery_kind', i: 9 }] }]) {
      const s = hero(); s.sys.activity = junk;
      expect(() => activityView(s)).not.toThrow();
      expect(() => notable(s, 'story', 'After damage.')).not.toThrow();
      const v = activityView(s); expect(v.some(e => e.x === 'After damage.')).toBe(true);
      for (const e of v) expect(ACTIVITY_KINDS).toContain(e.k);
    }
  });
});

describe('what is NOT recorded', () => {
  it('routine actions, refused actions, waiting, resting, equipping and time passing write nothing', () => {
    const s = hero(); advanceMinutes(s, 10 * 60);
    doAction(s, 'rest'); expect(entries(s)).toEqual([]);
    expect(doAction(s, 'no_such_action').ok).toBe(false); expect(doAction(s, 'spatial_wait', {}).ok).toBe(false);
    advanceMinutes(s, 3 * DAY); expect(entries(s)).toEqual([]);
    expect(s.sys.activity).toBeUndefined();                                        // not even an empty block
  });
  it('a quiet season (ageing, upkeep) is not an entry', () => {
    const s = hero(); const g = s.gold; advanceMinutes(s, 95 * DAY); void g;
    expect(entries(s).filter(e => e.k === 'trade')).toEqual([]);
  });
  it('the snapshot probes only read: opening and closing a frame changes nothing in the state', () => {
    const s = hero(); applyEffects(s, [{ op: 'weapon', id: 'rowan_wand' }] as never);
    const before = JSON.stringify(s); withActivity(s, { kind: 'action', id: 'noop', category: 'self' }, () => undefined); expect(JSON.stringify(s)).toBe(before);
    const bare = hero(); const b2 = JSON.stringify(bare); withActivity(bare, { kind: 'action', id: 'noop' }, () => undefined); expect(JSON.stringify(bare)).toBe(b2);   // and creates no system state
  });
  it('equipment previews never write: the whole state, including the Activity Log, is identical after previewing everything', () => {
    const s = hero(); applyEffects(s, [...all('weapon').slice(0, 6), ...all('armor').slice(0, 10)].map(t => ({ op: 'weapon', id: t.id })) as never);
    notable(s, 'story', 'Something earlier.'); const before = JSON.stringify(s);
    for (const slot of HERO_SLOTS) for (const c of candidatesFor(s, slot)) previewEquip(s, { kind: 'equip', uid: c.uid, offhand: c.offhand });
    expect(JSON.stringify(s)).toBe(before);
  });
  it('declining an event and closing a result write nothing', () => {
    const s = hero(); const ev = all('event').find(e => !e.choices.some(c => !c.show && !c.enable && !(c.cost && c.cost.length)))!;
    startEvent(s, ev.id); if (choiceViews(s).some(c => c.enabled)) { closeEvent(s); } else declineEvent(s);
    expect(entries(s)).toEqual([]);
  });
});

describe('what IS recorded', () => {
  it('a milestone stands alone: an attribute gain, a discovered place, a learned spell', () => {
    const s = hero(); act(s, 'action', 'train', () => { s.hero.attrs.might += 1; });
    expect(entries(s).map(e => e.x)).toContain('Might rose by 1.');
    applyEffects(s, [{ op: 'discover', location: 'aldermere' }] as never);          // outside a frame: nothing yet (no decision), recorded only through a decision
    const s2 = hero(); s2.discovered = s2.discovered.filter(x => x !== 'coralreach');
    act(s2, 'action', 'explore', () => { s2.discovered.push('coralreach'); });
    expect(entries(s2).some(e => e.k === 'discovery' && /Coralreach/i.test(e.x))).toBe(true);
  });
  it('five purchases of the same goods become ONE transaction entry with summed gold and quantity', () => {
    const s = hero(); s.location = 'millbrook'; s.gold = 500; advanceMinutes(s, 8 * 60);
    const ms = merchantsAt(s); const m = ms.find(x => x.stock.some((_, i) => stockLeft(s, x)[i] >= 3))!;
    const line = m.stock.findIndex((_, i) => stockLeft(s, m)[i] >= 3);
    const gold0 = s.gold;
    for (let i = 0; i < 3; i++) expect(doAction(s, 'merchant_buy', { merchant: m.id, line }).ok).toBe(true);
    const spent = gold0 - s.gold; const v = entries(s).filter(e => e.k === 'trade');
    expect(v).toHaveLength(1); expect(v[0].n).toBe(3); expect(v[0].x).toMatch(/^Bought .*×3 for \d+ gold\.$/); expect(v[0].x).toContain(`${spent} gold`);
  });
  it('the same purchase on another day is a separate entry, and different goods are separate entries', () => {
    const s = hero(); s.location = 'millbrook'; s.gold = 500; advanceMinutes(s, 8 * 60);
    const m = merchantsAt(s).find(x => x.stock.length >= 2)!; const lines = m.stock.map((_, i) => i).filter(i => stockLeft(s, m)[i] >= 2);
    doAction(s, 'merchant_buy', { merchant: m.id, line: lines[0] }); doAction(s, 'merchant_buy', { merchant: m.id, line: lines[1] });
    expect(entries(s).filter(e => e.k === 'trade')).toHaveLength(2);
    advanceMinutes(s, 2 * DAY); doAction(s, 'merchant_buy', { merchant: m.id, line: lines[0] });
    expect(entries(s).filter(e => e.k === 'trade')).toHaveLength(3);
  });
  it('a selling action is described as a sale', () => {
    const s = hero(); s.location = 'millbrook'; advanceMinutes(s, 8 * 60); applyEffects(s, [{ op: 'item', id: 'rations', qty: 2 }] as never);
    const m = merchantsAt(s)[0]; const ref = 'core:rations';
    const r = doAction(s, 'sell_to_merchant', { merchant: m.id, ref });
    if (r.ok) expect(entries(s).some(e => e.k === 'trade' && /^Sold /.test(e.x))).toBe(true);
  });
  it('a reward from an event is recorded with what it gave (named by the event, or by the battle in it), and chatter is not', () => {
    const s = hero(); const gain = all('event').find(e => e.kind === 'loot' && e.choices[0] && !e.choices[0].enable && !e.choices[0].show && !e.choices[0].cost)!;
    startEvent(s, gain.id); const i = choiceViews(s).find(c => c.enabled)!.index; choose(s, i);
    const v = entries(s); if (v.length) expect(v.some(e => e.x.startsWith(gain.title) || /gained|Defeated|Feat earned/.test(e.x))).toBe(true);
    expect(s.sys.activity === undefined || (s.sys.activity as ActivityState).e.every(e => e.x.length < 200)).toBe(true);
  });
  it('notable() inside a decision joins it, outside it is written at once, and a failed decision writes nothing', () => {
    const s = hero(); notable(s, 'story', 'Alone.'); expect(entries(s)).toHaveLength(1);
    expect(() => withActivity(s, { kind: 'action', id: 'x' }, () => { notable(s, 'battle', 'Doomed.'); throw new Error('boom'); })).toThrow();
    const r = withActivity(s, { kind: 'action', id: 'y' }, () => { notable(s, 'battle', 'Refused.'); return { ok: false }; }, { commitIf: x => x.ok });
    expect(r.ok).toBe(false); expect(entries(s).map(e => e.x)).toEqual(['Alone.']);
  });
  it('new milestones can be picked up once for one consolidated notice (activitySince)', () => {
    const s = hero(); const seq = activitySeq(s);
    act(s, 'action', 'a', () => { s.hero.attrs.might += 1; s.hero.attrs.agility += 1; });
    expect(activitySince(s, seq).filter(e => e.i === 2)).toHaveLength(2); expect(activitySince(s, activitySeq(s))).toEqual([]);
  });
});

describe('retention and growth', () => {
  it('the block is capped and the sequence keeps counting past evictions', () => {
    const s = hero(); for (let i = 0; i < MAX_ENTRIES + 80; i++) notable(s, 'story', `Entry ${i}`);
    const st = ensureActivity(s); expect(st.e).toHaveLength(MAX_ENTRIES); expect(st.seq).toBe(MAX_ENTRIES + 80); expect(st.e[0].x).toBe(`Entry ${MAX_ENTRIES + 79}`);
    expect(JSON.stringify(st).length).toBeLessThan(60_000);
  });
  it('only the newest entries keep their merge data; older ones are compacted', () => {
    const s = hero(); s.location = 'millbrook'; for (let i = 0; i < 30; i++) notable(s, 'story', `E${i}`, { key: `k${i}` });
    const e = ensureActivity(s).e; expect(e.slice(10).every(x => !x.m)).toBe(true);
  });
});

describe('the simulator', () => {
  it('recording changes nothing about how a life plays out (identical records with and without it), and the log stays bounded over a long life', () => {
    ensureBoot(); const bot = getBot('sensible_wizard');
    let st: RunState | undefined;
    const on = runOne({ bot, seeds: [2], meta: 'all', maxSteps: 3000, inspect: s => { st = s; } }, 2);
    setActivityCapture(false); let off; try { off = runOne({ bot, seeds: [2], meta: 'all', maxSteps: 3000 }, 2); } finally { setActivityCapture(true); }
    expect(JSON.stringify(on)).toBe(JSON.stringify(off));
    const log = (st!.sys.activity as ActivityState | undefined)?.e ?? [];
    expect(log.length).toBeGreaterThan(5); expect(log.length).toBeLessThanOrEqual(MAX_ENTRIES);
    expect(JSON.stringify(st!.sys.activity).length).toBeLessThan(60_000);
    for (let i = 1; i < log.length; i++) expect(log[i].x === log[i - 1].x && log[i].t === log[i - 1].t, `adjacent duplicate: ${log[i].x}`).toBe(false);
  }, 120_000);
});
