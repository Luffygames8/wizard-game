import { describe, it, expect, beforeEach } from 'vitest';
import { setup, run } from './fixture';
import { rand, rint, seedFromString, shuffle } from '../rng';
import { evalCond } from '../conditions';
import { applyEffects, canAfford, newCtx } from '../effects';
import { addMeter, getMeter, ladderLabel, meterTier } from '../meters';
import { spendTime, seasonName, year, ageYears, SLOTS_PER_SEASON } from '../clock';
import { doAction, capped, noteActivity, repeatMult, actionView, afterChange } from '../actions';
import { tierOdds, tierFor, oddsView } from '../checks';
import { attr, resMax } from '../mods';
import { all, registerContent, validateContent, clearContent } from '../db';
import { registerOddsRevealer } from '../registry';
import { relTierOf } from '../relations';
import { choiceViews, choose, closeEvent, drawEvent, startEvent, activeDecks } from '../events';
import { endRun, finishRun, computeLegacy, creationCost, newRun, raceBudget } from '../run';
import { newMeta, recordRun, buyUnlock, canBuy, loadMeta, saveMeta } from '../meta';
import { memoryStorage, saveRun, loadRun, exportCode, importCode, listSlots, deserialize } from '../save';

beforeEach(setup);

describe('rng', () => {
  it('is deterministic per seed', () => {
    const a = { rng: 7 }, b = { rng: 7 };
    const xs = Array.from({ length: 50 }, () => rand(a)), ys = Array.from({ length: 50 }, () => rand(b));
    expect(xs).toEqual(ys);
    expect(xs.every(x => x >= 0 && x < 1)).toBe(true);
  });
  it('rint stays in range and covers it', () => {
    const h = { rng: 1 }; const seen = new Set<number>();
    for (let i = 0; i < 500; i++) { const v = rint(h, 1, 6); expect(v).toBeGreaterThanOrEqual(1); expect(v).toBeLessThanOrEqual(6); seen.add(v); }
    expect(seen.size).toBe(6);
  });
  it('seeds from strings and shuffles stably', () => {
    expect(seedFromString('abc')).toBe(seedFromString('abc'));
    expect(seedFromString('123')).toBe(123);
    expect(shuffle({ rng: 3 }, [1, 2, 3, 4, 5])).toEqual(shuffle({ rng: 3 }, [1, 2, 3, 4, 5]));
  });
  it('the same seed and choices replay the same run', () => {
    const play = () => { const s = run(); for (let i = 0; i < 10; i++) { s.location = 'woods'; doAction(s, 'explore'); if (s.pending) { choose(s, choiceViews(s).find(c => c.enabled)!.index); closeEvent(s); } } return JSON.stringify({ ...s, runId: '' }); };
    expect(play()).toEqual(play());
  });
});

describe('run creation', () => {
  it('builds a custom hero from class + race + lineage + purchases', () => {
    const s = run({ lineage: 'highborn', attrBuy: { might: 2 } });
    expect(s.hero.attrs.intellect).toBe(9);
    expect(s.hero.attrs.charisma).toBe(7); // 5 + race 1 + lineage 1
    expect(s.hero.attrs.might).toBe(6);
    expect(s.res.mana.max).toBe(40);
    expect(s.res.corruption).toEqual({ cur: 0, max: 100 });
    expect(s.gold).toBe(10);
    expect(s.calamity.id).toBe('blight');
    expect(s.meters.social_class).toBe(1); // family 'poor'
    expect(s.discovered).toContain('woods');
    expect(s.discovered).not.toContain('ruin'); // hidden
  });
  it('enforces the custom point budget', () => {
    expect(creationCost({ mode: 'custom', background: 'noble_heir', family: 'rich', gift: 'quick' }).cost).toBe(13);
    expect(() => run({ background: 'noble_heir', family: 'rich', gift: 'quick' })).toThrow(/budget/);
    // each race has its own budget (roadmap §6.4): the fixture human's +1 Charisma costs a point, the dwarf's +2 Might and long life three
    expect(raceBudget('human').budget).toBe(9); expect(raceBudget('dwarf').budget).toBe(8);
    expect(raceBudget('dwarf').why.join(' ')).toMatch(/attributes/);
    expect(() => run({ background: 'noble_heir', family: 'rich', gift: 'quick', flaw: 'frail' })).toThrow(/Over budget: 10\/9/);
    expect(() => run({ background: 'noble_heir', family: 'rich', flaw: 'frail' })).not.toThrow();
  });
  it('preset mode fills everything from the preset', () => {
    const s = newRun({ startAge: 16, mode: 'preset', preset: 'hedge_mage', seed: 1 });
    expect(s.hero.class).toBe('wizard');
    expect(s.inventory).toMatchObject([{ id: 'herb', qty: 2 }]); expect(s.inventory[0].prov?.[0].origin).toBeDefined();
  });
  it('random mode never picks locked content and flags the legacy bonus', () => {
    for (let i = 0; i < 30; i++) {
      const s = newRun({ startAge: 16, mode: 'random', seed: i });
      expect(s.hero.class).not.toBe('secret');
      expect(s.flags.random_mode).toBe(true);
    }
    expect(() => run({ class: 'secret' })).toThrow(/locked/);
    const meta = newMeta(); meta.unlocks.push('class_secret');
    expect(() => run({ class: 'secret' }, meta)).not.toThrow();
  });
  it('spawns echoes from past runs', () => {
    const meta = newMeta();
    for (let i = 0; i < 5; i++) meta.runs.push({ runId: `x${i}`, name: `Old${i}`, race: 'human', class: 'wizard', outcome: i % 2 ? 'win' : 'loss', ageYears: 40, villain: i === 4, turn: 10, legacy: 5, gold: 100 });
    let found = 0;
    for (let seed = 0; seed < 20; seed++) found += Object.values(run({ seed }, meta).npcs).filter(n => n.echo).length;
    expect(found).toBeGreaterThan(0);
  });
});

describe('conditions', () => {
  it('evaluates leaves and combinators', () => {
    const s = run();
    expect(evalCond(s, { class: 'wizard', race: ['dwarf', 'human'] })).toBe(true);
    expect(evalCond(s, { any: [{ class: 'swordsman' }, { gold: { min: 10 } }] })).toBe(true);
    expect(evalCond(s, { not: { location: 'town' } })).toBe(false);
    expect(evalCond(s, { attr: { id: 'intellect', min: 10 } })).toBe(false);
    expect(evalCond(s, { service: 'temple' })).toBe(true);
    expect(evalCond(s, { season: 'spring', time: 'dawn', age: { min: 16, max: 16 } })).toBe(true);
    expect(evalCond(s, { meter: { id: 'fame', max: 0 } })).toBe(true);
    expect(() => evalCond(s, { bogus: 1 } as never)).toThrow(/unknown condition/);
  });
});

describe('effects & modifiers', () => {
  it('applies core ops and notes them', () => {
    const s = run();
    const ctx = applyEffects(s, [{ op: 'gold', amount: 15 }, { op: 'item', id: 'herb', qty: 3 }, { op: 'res', id: 'health', amount: -10 }, { op: 'flag', id: 'x', value: 3 }, { op: 'injury', id: 'limp' }]);
    expect(s.gold).toBe(25);
    expect(s.inventory[0]).toMatchObject({ id: 'herb', qty: 3 });
    expect(s.res.health.cur).toBe(20);
    expect(s.flags.x).toBe(3);
    expect(attr(s, 'agility')).toBe(3); // 5 - 2 limp
    expect(ctx.notes.length).toBeGreaterThanOrEqual(4);
  });
  it('if / random / chain / schedule / discover', () => {
    const s = run();
    applyEffects(s, [{ op: 'if', cond: { class: 'wizard' }, then: [{ op: 'flag', id: 'yes' }], else: [{ op: 'flag', id: 'no' }] }]);
    expect(s.flags.yes).toBe(true); expect(s.flags.no).toBeUndefined();
    applyEffects(s, [{ op: 'random', options: [{ weight: 1, effects: [{ op: 'flag', id: 'r' }] }] }]);
    expect(s.flags.r).toBe(true);
    applyEffects(s, [{ op: 'discover', location: 'ruin' }, { op: 'schedule', event: 'wolf', inSeasons: 2 }]);
    expect(s.discovered).toContain('ruin');
    expect(s.scheduled).toHaveLength(1);
  });
  it('checks affordability of costs', () => {
    const s = run();
    expect(canAfford(s, [{ op: 'gold', amount: -10 }])).toBe(true);
    expect(canAfford(s, [{ op: 'gold', amount: -11 }])).toBe(false);
    expect(canAfford(s, [{ op: 'pay', amount: 500, allowDebt: true }])).toBe(true);
    applyEffects(s, [{ op: 'pay', amount: 30, allowDebt: true }]);
    expect(s.gold).toBe(0); expect(s.debt.amount).toBe(20);
  });
  it('modifiers from race, talent, flaw stack', () => {
    const s = run({ race: 'dwarf', gift: 'quick', flaw: 'frail' });
    expect(resMax(s, 'health')).toBe(35); // 30 + 10 - 5
    expect(attr(s, 'agility')).toBe(7);
  });
  it('scale applies diminishing returns only where marked', () => {
    const s = run();
    applyEffects(s, [{ op: 'gold', amount: 100, scale: true }, { op: 'gold', amount: 100 }], newCtx({ scale: 0.5 }));
    expect(s.gold).toBe(10 + 50 + 100);
  });
});

describe('meters', () => {
  it('clamps, tracks peaks, crosses thresholds and handles keys', () => {
    const s = run();
    addMeter(s, 'fame', 60);
    expect(getMeter(s, 'fame')).toBe(60);
    expect(s.log.some(l => l.text.includes('Adventurer'))).toBe(true);
    addMeter(s, 'infamy', 5000);
    expect(getMeter(s, 'infamy')).toBe(100);
    expect(meterTier('fame', 1300)?.label).toBe('Legend');
    addMeter(s, 'reputation', 40, '$region');
    expect(getMeter(s, 'reputation', 'vale')).toBe(40);
    expect(getMeter(s, 'reputation', 'deep')).toBe(0);
    expect(ladderLabel('noble_rank', 3)).toBe('Count');
    expect(ladderLabel('social_class', 0)).toBe('Destitute');
  });
  it('every standing meter follows the 2 sources / 2 uses / 1 tension rule', () => {
    const ms = all('meter');
    expect(ms).toHaveLength(12);
    for (const m of ms) { expect(m.sources.length).toBeGreaterThanOrEqual(2); expect(m.uses.length).toBeGreaterThanOrEqual(2); expect(m.tension.length).toBeGreaterThan(10); }
  });
  it('decays toward its resting value each season', () => {
    const s = run();
    addMeter(s, 'infamy', 10);
    spendTime(s, SLOTS_PER_SEASON);
    expect(getMeter(s, 'infamy')).toBe(9);
  });
});

describe('clock', () => {
  it('advances slots, seasons, years and age', () => {
    const s = run();
    const y0 = year(s);
    spendTime(s, 3); expect(s.clock.turn).toBe(0);
    spendTime(s, 1); expect(s.clock.turn).toBe(1); expect(seasonName(s)).toBe('summer');
    spendTime(s, 12); expect(year(s)).toBe(y0 + 1); expect(ageYears(s)).toBe(17);
  });
  it('season hooks regenerate, advance doom, and reset caps', () => {
    const s = run();
    s.res.mana.cur = 0; s.caps['xp:test'] = 5;
    s.calamity.started = true; // doom runs only after the trigger chain
    spendTime(s, 4);
    expect(s.res.mana.cur).toBe(10);
    expect(s.calamity.doom).toBe(2);
    expect(s.caps).toEqual({});
  });
});

describe('actions: diminishing returns, stagnation, caps', () => {
  it('repeats lose value and raise stagnation; variety lowers it', () => {
    const s = run();
    const mults = [0, 1, 2, 3].map(() => noteActivity(s, 'study'));
    expect(mults[0]).toBe(1);
    expect(mults[1]).toBeLessThan(mults[0]);
    expect(mults[3]).toBeLessThan(mults[2]);
    expect(s.res.stagnation.cur).toBeGreaterThan(0);
    const before = s.res.stagnation.cur;
    noteActivity(s, 'explore'); noteActivity(s, 'rest');
    expect(s.res.stagnation.cur).toBeLessThan(before);
    expect(mults[1]).toBeCloseTo(0.75 * (1 - s.res.stagnation.cur / 200), 0);
    expect(repeatMult(99)).toBe(0.1);
  });
  it('exploring the same place again and again finds less (Phase 4: repeat curve gates the event draw)', () => {
    let first = 0, fifth = 0;
    for (let seed = 1; seed <= 200; seed++) {
      const s = run({ seed });
      s.location = 'woods';
      for (let k = 0; k < 5; k++) {
        s.clock.slot = 0;
        doAction(s, 'explore');
        if (s.pending) { if (k === 0) first++; if (k === 4) fifth++; s.pending = undefined; s.queue = []; }
      }
    }
    expect(first).toBe(200);          // the first look always turns something up
    expect(fifth).toBeLessThan(60);    // the 5th straight repeat: ~10%
  });
  it('per-season caps limit an XP source', () => {
    const s = run();
    expect(capped(s, 'study', 20, 30)).toBe(20);
    expect(capped(s, 'study', 20, 30)).toBe(10);
    expect(capped(s, 'study', 20, 30)).toBe(0);
    spendTime(s, 4);
    expect(capped(s, 'study', 20, 30)).toBe(20);
  });
  it('doAction spends time and blocks while an event is pending', () => {
    const s = run();
    expect(doAction(s, 'rest').ok).toBe(true);
    expect(s.clock.slot).toBe(1);
    startEvent(s, 'market_day');
    expect(actionView(s, 'rest').ok).toBe(false);
  });
  it('travel requires a discovered connection', () => {
    const s = run();
    expect(doAction(s, 'travel', { to: 'ruin' }).ok).toBe(false);
    s.pending = undefined;
    const r = doAction(s, 'travel', { to: 'woods' });
    expect(r.ok).toBe(true); expect(s.location).toBe('woods');
  });
  it('repeated market work pays less each time', () => {
    const s = run();
    const pay: number[] = [];
    for (let i = 0; i < 4; i++) { const g = s.gold; startEvent(s, 'market_day'); choose(s, 0); closeEvent(s); pay.push(s.gold - g); }
    expect(pay[0]).toBe(20);
    expect(pay[3]).toBeLessThan(pay[1]);
  });
});

describe('checks & odds', () => {
  it('tiers follow the rules', () => {
    expect(tierFor(20, 5, 30)).toBe('crit');
    expect(tierFor(10, 24, 14)).toBe('crit');
    expect(tierFor(10, 15, 14)).toBe('success');
    expect(tierFor(10, 11, 14)).toBe('partial');
    expect(tierFor(10, 5, 14)).toBe('fail');
    expect(tierFor(1, 15, 14)).toBe('partial');
  });
  it('odds sum to 1 and get better with bonus', () => {
    const a = tierOdds(0, 14), b = tierOdds(6, 14);
    expect(Object.values(a).reduce((x, y) => x + y)).toBeCloseTo(1);
    expect(b.success + b.crit).toBeGreaterThan(a.success + a.crit);
  });
  it('shows bands by default and exact odds to the clever', () => {
    const s = run();
    const chk = { dc: 14, using: [{ attr: 'might' as const }, { attr: 'agility' as const }] };
    expect(oddsView(s, chk).mode).toBe('band');
    expect(oddsView(s, chk).bonus).toBe(2); // best of might 4, agility 5 → floor(5/2)
    s.hero.attrs.intellect = 20;
    expect(oddsView(s, chk).mode).toBe('band'); // raw Intellect doesn't reveal odds
    registerOddsRevealer(st => (st.flags.divination ? 'exact' : null));
    s.flags.divination = true;
    expect(oddsView(s, chk).mode).toBe('exact');
    expect(oddsView(s, chk).text).toMatch(/%$/);
  });
});

describe('events', () => {
  it('builds decks from location, region, kind and calamity stage', () => {
    const s = run();
    const d = activeDecks(s);
    expect(d.has('town')).toBe(true); expect(d.has('vale')).toBe(true); expect(d.has('kind:settlement')).toBe(true);
    expect(d.has('blight')).toBe(false);
    s.calamity.started = true; s.calamity.doom = 30; applyEffects(s, [{ op: 'doom', amount: 0 }]);
    expect(activeDecks(s).has('blight')).toBe(true);
    expect(s.flags.blight_spread).toBe(true);
  });
  it('filters choices by show/enable/cost and resolves checks', () => {
    const s = run(); s.location = 'woods';
    startEvent(s, 'wolf');
    const v = choiceViews(s);
    expect(v.map(c => c.text)).toEqual(['Fight', 'Bribe', 'Wizard trick']);
    expect(v[1].enabled).toBe(false);
    expect(v[0].odds).toBeDefined();
    choose(s, 0);
    expect(s.pending?.result?.tier).toBeDefined();
    expect(s.pending?.result?.roll?.dc).toBe(14);
    closeEvent(s);
    expect(s.pending).toBeUndefined();
    expect(s.seen.wolf).toBe(0);
    const sw = run({ class: 'swordsman' }); startEvent(sw, 'wolf');
    expect(choiceViews(sw).map(c => c.text)).not.toContain('Wizard trick');
    expect(() => choose(sw, 2)).toThrow();
  });
  it('respects once and cooldown', () => {
    const s = run(); s.location = 'woods';
    const drawn = new Set<string>();
    for (let i = 0; i < 40; i++) { const id = drawEvent(s); if (id) { drawn.add(id); startEvent(s, id); choose(s, choiceViews(s).find(c => c.enabled)!.index); closeEvent(s); } }
    expect(s.seen.shrine === undefined || drawn.has('shrine')).toBe(true);
    // wolf is on cooldown right after being seen
    s.seen.wolf = s.clock.turn; s.seen.blight_rumor = s.clock.turn; s.seen.shrine = s.clock.turn;
    expect(drawEvent(s)).toBeUndefined();
  });
  it('runs a chain to completion and averts the calamity', () => {
    const s = run();
    startEvent(s, 'blight_rumor'); choose(s, 0); closeEvent(s);
    expect(s.chains.cure_blight).toBe('rumor');
    applyEffects(s, [{ op: 'chain', id: 'cure_blight', to: 'source' }]);
    expect(s.queue).toContain('blight_source');
    closeEvent(s);
    expect(s.pending?.id).toBe('blight_source');
    choose(s, 0); closeEvent(s);
    expect(s.chains.cure_blight).toBe('done');
    expect(s.flags.calamity_averted).toBe(true);
    expect(getMeter(s, 'fame')).toBe(50);
  });
  it('scheduled events fire when due', () => {
    const s = run();
    applyEffects(s, [{ op: 'schedule', event: 'market_day', inSeasons: 1 }]);
    spendTime(s, 4);
    expect(s.pending?.id).toBe('market_day');
  });
});

describe('losing and winning', () => {
  it('corruption ends the run and marks a future villain', () => {
    const s = run(); applyEffects(s, [{ op: 'res', id: 'corruption', amount: 100 }]); afterChange(s);
    expect(s.result?.cause).toBe('corruption');
    const meta = newMeta(); recordRun(meta, s);
    expect(meta.runs[0].villain).toBe(true);
  });
  it('death, madness and debt end the run', () => {
    const s = run();
    applyEffects(s, [{ op: 'res', id: 'health', amount: -999 }]); afterChange(s);
    expect(s.result?.cause).toBe('death');
    expect(s.status).toBe('ended');
    expect(doAction(s, 'rest').ok).toBe(false);
    const m = run(); m.res.sanity.cur = 0; startEvent(m, 'market_day'); choose(m, 0);
    expect(m.result?.cause).toBe('madness');
    const debt = run(); debt.debt.amount = 1000;
    for (let i = 0; i < 6 && debt.status === 'active'; i++) { spendTime(debt, 4); doAction(debt, 'rest'); }
    expect(debt.result?.cause).toBe('debt');
  });
  it('the calamity completing ends the run', () => {
    const s = run();
    for (let i = 0; i < 30 && s.status === 'active'; i++) doAction(s, 'end_season');
    expect(s.result?.cause).toBe('calamity');
  });
  it('averting the calamity stops the clock', () => {
    const s = run(); s.flags.calamity_averted = true;
    for (let i = 0; i < 30; i++) doAction(s, 'end_season');
    expect(s.status).toBe('active');
  });
  it('old age eventually takes everyone', () => {
    const s = run(); s.flags.calamity_averted = true; s.hero.ageSeasons = 75 * 4;
    for (let i = 0; i < 200 && s.status === 'active'; i++) doAction(s, 'end_season');
    expect(s.result?.cause).toBe('old_age');
  });
  it('legacy is itemized, rewards wins, ascension and random mode', () => {
    const s = run(); s.clock.turn = 8; addMeter(s, 'fame', 100);
    const loss = computeLegacy(s, 'loss');
    const win = computeLegacy(s, 'win', 'archmage');
    expect(loss.parts.years).toBe(4); expect(loss.parts.fame).toBe(4);
    expect(win.total).toBe(loss.total + 80);
    s.ascension = 2;
    expect(computeLegacy(s, 'loss').total).toBeGreaterThan(loss.total);
    // Phase 11 (replaces "endRun win ends the run"): the win is secured, the life continues, and a later death
    // ends it as a win with the victory's Legacy counted once
    endRun(s, 'win', 'archmage');
    expect(s.status).toBe('active'); expect(s.victory?.path).toBe('archmage'); expect(s.victoryChoice).toBe(true);
    endRun(s, 'win', 'throne'); expect(s.victory?.path).toBe('archmage'); // the first victory sticks
    endRun(s, 'loss', 'death');
    expect(s.status).toBe('ended'); expect(s.result).toMatchObject({ kind: 'win', path: 'archmage', cause: 'death' });
    expect(s.result!.legacy.parts.victory).toBe(win.parts.victory);
  });
});

describe('meta', () => {
  it('credits a run once, buys unlocks, persists separately', () => {
    const meta = newMeta(); const store = memoryStorage();
    const s = run(); s.clock.turn = 40; endRun(s, 'loss', 'death');
    const got = recordRun(meta, s);
    expect(got).toBeGreaterThan(0);
    expect(recordRun(meta, s)).toBe(0);
    expect(meta.runs[0].name).toBe('Test');
    meta.legacy = 100;
    expect(canBuy(meta, 'asc_1')).toMatch(/Requires/);
    expect(buyUnlock(meta, 'class_secret')).toBe(true);
    expect(buyUnlock(meta, 'asc_1')).toBe(true);
    expect(meta.legacy).toBe(60);
    expect(meta.ascension.unlocked).toBe(0);
    const w = run({ seed: 9 }); endRun(w, 'win', 'archmage'); expect(recordRun(meta, w)).toBe(0); finishRun(w); recordRun(meta, w);
    expect(meta.ascension.unlocked).toBe(1);
    saveMeta(store, meta); saveRun(store, '1', s);
    expect(loadMeta(store)).toEqual(meta);
    expect(store.keys().filter(k => k.includes('meta'))).toHaveLength(1);
  });
  it('heirs come from institutions a former character founded, once each', () => {
    const meta = newMeta();
    meta.runs.push({ runId: 'old', name: 'Old Master', race: 'human', class: 'wizard', outcome: 'loss', ageYears: 70, villain: false, turn: 50, legacy: 9, gold: 400, founded: 'Emberhall Academy' });
    meta.runs.push({ runId: 'nobody', name: 'Drifter', race: 'human', class: 'wizard', outcome: 'loss', ageYears: 30, villain: false, turn: 20, legacy: 3, gold: 0 });
    const s = run({ heirOf: 'old' }, meta);
    expect(s.gold).toBe(35); expect(s.flags.heir_school).toBe('Emberhall Academy');
    expect(() => run({ heirOf: 'old' }, meta)).toThrow();
    expect(() => run({ heirOf: 'nobody' }, meta)).toThrow();
  });
});

describe('save / load', () => {
  it('round-trips through slots and export codes', () => {
    const store = memoryStorage();
    const s = run(); applyEffects(s, [{ op: 'gold', amount: 77 }, { op: 'meter', id: 'piety', key: 'sun', amount: 5 }]);
    saveRun(store, 'auto', s);
    expect(loadRun(store, 'auto')).toEqual(s);
    expect(importCode(exportCode(s))).toEqual(s);
    expect(listSlots(store).find(x => x.slot === 'auto')?.summary?.name).toBe('Test');
    expect(loadRun(store, '2')).toBeNull();
  });
  it('rejects junk, v1 saves and future versions', () => {
    expect(() => deserialize('{"hero":{}}')).toThrow(/version 1/);
    expect(() => deserialize('{"format":"other"}')).toThrow();
    expect(() => deserialize(JSON.stringify({ format: 'arcane-life', version: 99, run: {} }))).toThrow(/newer/);
  });
});

describe('content validation', () => {
  it('the fixture world is valid', () => { expect(validateContent()).toEqual([]); });
  it('catches bad content', () => {
    registerContent('event', [
      { id: 'bad', title: 't', text: 't', decks: ['x'], kind: 'npc', cond: { nonsense: 1 }, choices: [{ text: 'c', outcomes: [{ text: 'o', effects: [{ op: 'teleport' }, { op: 'attr', id: 'beauty', amount: 1 }] }] }] },
      { id: 'Bad Id', title: 't', text: 't', decks: [], kind: 'npc', choices: [] },
    ] as never);
    registerContent('location', [{ id: 'island', name: 'I', desc: 'd', region: 'nowhere', kind: 'wild', tier: 1, connections: { town: 1 }, danger: 1 }]);
    const msgs = validateContent().map(i => `${i.id}: ${i.message}`).join('\n');
    expect(msgs).toMatch(/unknown condition "nonsense"/);
    expect(msgs).toMatch(/unknown effect op "teleport"/);
    expect(msgs).toMatch(/bad args for "attr"/);
    expect(msgs).toMatch(/lower_snake_case/);
    expect(msgs).toMatch(/unknown region nowhere/);
    expect(msgs).toMatch(/one-way/);
    clearContent();
  });
  it('relationship tiers map from values', () => {
    expect(relTierOf(-100)).toBe('nemesis'); expect(relTierOf(0)).toBe('stranger'); expect(relTierOf(45)).toBe('close_friend'); expect(relTierOf(100)).toBe('sworn_ally');
  });
});
