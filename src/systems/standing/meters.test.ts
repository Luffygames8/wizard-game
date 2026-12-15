import { describe, it, expect, beforeEach } from 'vitest';
import { applyEffects, newCtx, getMeter, setMeter, addMeter, doAction, actionView, modded, activeDecks, resMax, evalCond, choose, closeEvent, type RunState } from '../../core';
import { world, hero, season } from './testWorld';
import { st, socialClass } from './state';
import { arrestChance } from './law';
import { standingView } from './view';
import { hiddenDeed } from '../../data/standing/witness';

beforeEach(() => world());
const fx = (s: any, effs: any[]) => applyEffects(s, effs, newCtx());

describe('fame & infamy', () => {
  it('fame makes you findable (deck keys at thresholds)', () => {
    const s = hero();
    expect(activeDecks(s).has('fame_high')).toBe(false);
    setMeter(s, 'fame', 250);
    const d = activeDecks(s);
    expect(d.has('fame_high')).toBe(true);
    expect(d.has('fame:known')).toBe(true);
    expect(d.has('fame:hunted')).toBe(false);
    setMeter(s, 'fame', 600);
    expect(activeDecks(s).has('fame:hunted')).toBe(true);
  });
  it('infamy brings guards and bounty decks; scandal drops prestige sharply', () => {
    const s = hero();
    setMeter(s, 'prestige', 100);
    addMeter(s, 'infamy', 10);
    expect(getMeter(s, 'prestige')).toBe(70);
    setMeter(s, 'infamy', 55);
    const d = activeDecks(s);
    expect(d.has('guards') && d.has('bounty') && d.has('infamy:wanted')).toBe(true);
  });
  it('lie low trades fame for fading infamy, with diminishing returns', () => {
    const s = hero();
    setMeter(s, 'infamy', 80); setMeter(s, 'fame', 100);
    const cuts: number[] = [];
    for (let i = 0; i < 5; i++) { s.pending = undefined; s.queue = []; s.location = 'woods'; const b = getMeter(s, 'infamy'); doAction(s, 'standing:lie_low'); cuts.push(b - getMeter(s, 'infamy')); }
    expect(cuts[0]).toBeGreaterThan(cuts[4]);
    expect(getMeter(s, 'fame')).toBeLessThan(100);
  });
});

describe('arrest → trial → prison / execution', () => {
  it('arrest chance scales with infamy, only in settlements, and sanctuary/beloved protect you', () => {
    const s = hero();
    expect(arrestChance(s)).toBe(0);
    setMeter(s, 'infamy', 60);
    const p = arrestChance(s);
    expect(p).toBeGreaterThan(0.1);
    s.location = 'woods';
    expect(arrestChance(s)).toBe(0);
    s.location = 'town';
    setMeter(s, 'reputation', 80, 'vale');
    expect(arrestChance(s)).toBeCloseTo(p * 0.5);
    setMeter(s, 'piety', 65, 'sun'); // town has temple:sun
    expect(arrestChance(s)).toBe(0);
  });
  it('high infamy in town eventually queues an arrest; facing the gallows ends the run by execution', () => {
    const s = hero();
    setMeter(s, 'infamy', 100);
    let arrested = false;
    for (let i = 0; i < 30 && !arrested; i++) { season(s); arrested = s.pending?.id === 'standing_arrest'; if (!arrested) setMeter(s, 'infamy', 100); }
    expect(arrested).toBe(true);
    choose(s, 0); // go quietly → capital trial
    closeEvent(s);
    expect(s.pending?.id).toBe('standing_trial_capital');
    s.pending = { id: 'standing_execution_eve' };
    choose(s, 2);
    expect(s.status).toBe('ended');
    expect(s.result?.cause).toBe('execution');
  });
  it('serving a sentence costs seasons and lowers infamy; nothing else is charged while imprisoned', () => {
    const s = hero();
    setMeter(s, 'infamy', 60); s.gold = 0;
    const turn = s.clock.turn;
    s.pending = { id: 'standing_prison_long' };
    choose(s, 0);
    expect(s.clock.turn - turn).toBe(4);
    expect(getMeter(s, 'infamy')).toBeLessThan(30);
    expect(s.flags.imprisoned).toBeUndefined();
  });
  it('a skilled prisoner escapes, becomes a fugitive and earns Jailbreak; a pardon clears it', () => {
    const s = hero();
    s.hero.attrs.agility = 30;
    setMeter(s, 'infamy', 30);
    s.pending = { id: 'standing_prison_short' };
    choose(s, 1);
    expect(s.flags.fugitive).toBe(true);
    expect(evalCond(s, { feat: 'jailbreak' })).toBe(true);
    expect(activeDecks(s).has('fugitive')).toBe(true);
    closeEvent(s);
    setMeter(s, 'influence', 50);
    s.location = 'capital';
    const inf = getMeter(s, 'infamy');
    expect(doAction(s, 'standing:pardon').ok).toBe(true);
    expect(getMeter(s, 'infamy')).toBeLessThan(inf);
    expect(s.flags.fugitive).toBeUndefined();
  });
  it('life imprisonment can end the run', () => {
    const s = hero();
    s.pending = { id: 'standing_prison_life' };
    choose(s, 2);
    expect(s.result?.cause).toBe('imprisonment');
  });
});

describe('prestige, social class, influence', () => {
  it('prestige upkeep is paid, covered by a gala, or prestige slips', () => {
    const s = hero({ family: 'rich' }); // Burgher
    setMeter(s, 'prestige', 150); s.gold = 1000; st(s).lifestyleCap = 3;
    season(s);
    expect(st(s).ledger.patronage).toBe(10);
    s.gold = 0;
    season(s);
    expect(getMeter(s, 'prestige')).toBeLessThan(150);
    s.gold = 1000; setMeter(s, 'social_class', 3); // unpaid upkeep also dropped the class
    expect(doAction(s, 'standing:host_gala').ok).toBe(true);
    const p = getMeter(s, 'prestige');
    season(s);
    expect(st(s).ledger.patronage).toBeUndefined();
    expect(getMeter(s, 'prestige')).toBeGreaterThan(p - 1);
  });
  it('lifestyle upkeep: unpaid → class drops and costs prestige; wealth lifts class', () => {
    const s = hero({ family: 'rich' });
    expect(socialClass(s)).toBe(3);
    setMeter(s, 'prestige', 100); s.gold = 0;
    season(s);
    expect(socialClass(s)).toBe(2);
    expect(getMeter(s, 'prestige')).toBeLessThan(90);
    s.gold = 200;
    season(s);
    expect(socialClass(s)).toBe(3);
    // Noble class needs a barony
    s.gold = 100000; setMeter(s, 'social_class', 4);
    season(s);
    expect(socialClass(s)).toBe(4);
  });
  it('living modestly halves the prestige hit and stops wealth from lifting you', () => {
    const s = hero({ family: 'rich' });
    setMeter(s, 'prestige', 100);
    doAction(s, 'standing:lifestyle', { dir: 'down' });
    expect(socialClass(s)).toBe(2);
    expect(getMeter(s, 'prestige')).toBe(100 - 7);
    s.gold = 1000;
    season(s);
    expect(socialClass(s)).toBe(2);
    doAction(s, 'standing:lifestyle', { dir: 'up' });
    season(s);
    expect(socialClass(s)).toBe(3);
  });
  it('social class changes prices and event decks; guild rank eases rising', () => {
    const s = hero({ family: 'poor' });
    expect(modded(s, 'price:buy', 100)).toBeCloseTo(105);
    expect(activeDecks(s).has('class:low')).toBe(true);
    const before = standingView(s).upkeep.nextClassAt!;
    setMeter(s, 'guild_rank', 4, 'smiths');
    expect(standingView(s).upkeep.nextClassAt!).toBeLessThan(before);
  });
  it('favors: generic conversion with diminishing returns (no positive EV after 4 repeats)', () => {
    const s = hero();
    setMeter(s, 'influence', 200);
    const gains: number[] = [];
    for (let i = 0; i < 5; i++) { s.pending = undefined; s.queue = []; const g = s.gold; doAction(s, 'standing:favor', { kind: 'gold' }); gains.push(s.gold - g); }
    expect(gains[0]).toBeGreaterThan(gains[4]);
    expect(gains[4]).toBeLessThanOrEqual(4);
    expect(doAction(s, 'standing:favor', { kind: 'license', license: 'academy' }).ok).toBe(true);
    expect(s.flags['license:academy']).toBe(true);
    expect(actionView(s, 'standing:favor', { kind: 'license', license: 'academy' }).ok).toBe(false);
  });
});

describe('piety, reputation, morality', () => {
  it('offerings at a temple raise piety, cool rival gods, unlock blessings and healing', () => {
    const s = hero();
    setMeter(s, 'piety', 10, 'moon');
    expect(doAction(s, 'standing:offering').ok).toBe(true);
    expect(getMeter(s, 'piety', 'sun')).toBe(8);
    expect(getMeter(s, 'piety', 'moon')).toBeLessThan(10);
    expect(actionView(s, 'standing:temple_healing').ok).toBe(false);
    const hp = resMax(s, 'health');
    setMeter(s, 'piety', 30, 'sun');
    expect(resMax(s, 'health')).toBe(hp + 5); // Warmth blessing
    s.res.health.cur = 1;
    expect(doAction(s, 'standing:temple_healing').ok).toBe(true);
    expect(s.res.health.cur).toBeGreaterThan(10);
    expect(activeDecks(s).has('devotee:sun')).toBe(true);
  });
  it('tithes are due each season for the faithful; unpaid tithes cost piety', () => {
    const s = hero();
    setMeter(s, 'piety', 40, 'sun'); s.gold = 1000;
    season(s);
    expect(st(s).ledger['tithe:sun']).toBe(30);
    s.gold = 0;
    const p = getMeter(s, 'piety', 'sun');
    season(s);
    expect(getMeter(s, 'piety', 'sun')).toBeLessThan(p - 1);
  });
  it('temple service is a season-long activity', () => {
    const s = hero();
    const t = s.clock.turn;
    expect(doAction(s, 'standing:temple_service').ok).toBe(true);
    expect(s.clock.turn).toBe(t + 1);
    expect(getMeter(s, 'piety', 'sun')).toBeGreaterThan(0);
  });
  it('regional reputation moves prices; helping a faction hurts its rival', () => {
    const s = hero();
    const base = modded(s, 'price:buy', 100);
    setMeter(s, 'reputation', 50, 'vale');
    expect(modded(s, 'price:buy', 100)).toBeCloseTo(base * 0.9);
    addMeter(s, 'reputation', 20, 'faction:crown');
    expect(getMeter(s, 'reputation', 'faction:thieves')).toBe(-10);
  });
  it('hidden deeds: morality always moves, public standing only if witnessed; mismatch can be exposed', () => {
    const s = hero();
    fx(s, hiddenDeed(-50, 0, { reputation: -10 }));
    expect(getMeter(s, 'morality')).toBe(-50);
    expect(getMeter(s, 'reputation', 'vale')).toBe(0);
    fx(s, hiddenDeed(-10, 1, { reputation: -10 }));
    expect(s.flags.witnessed).toBe(true);
    expect(getMeter(s, 'reputation', 'vale')).toBe(-10);
    s.location = 'woods';
    let exposed = false;
    for (let i = 0; i < 80 && !exposed; i++) { setMeter(s, 'reputation', 50, 'vale'); setMeter(s, 'fame', 100); setMeter(s, 'morality', -60); season(s); exposed = !!s.flags.exposed; }
    expect(exposed).toBe(true);
    expect(activeDecks(s).has('morality:cruel')).toBe(true);
  });
});

describe('every meter matters', () => {
  it('each of the 12 standing meters has a gameplay hook here', () => {
    const s = hero();
    const decks = (f: (s: RunState) => void, key: string) => { const t = hero({ seed: 11 }); f(t); return activeDecks(t).has(key); };
    const checks: Record<string, boolean> = {
      fame: decks(t => setMeter(t, 'fame', 300), 'fame_high'),
      honor: decks(t => setMeter(t, 'honor', 50), 'honor:honorable'),
      prestige: decks(t => setMeter(t, 'prestige', 400), 'prestige:eminent'),
      infamy: decks(t => setMeter(t, 'infamy', 30), 'guards'),
      morality: decks(t => setMeter(t, 'morality', 70), 'morality:saintly'),
      piety: decks(t => setMeter(t, 'piety', 30, 'sun'), 'devotee:sun'),
      influence: (() => { setMeter(s, 'influence', 50); s.location = 'capital'; setMeter(s, 'infamy', 20); return actionView(s, 'standing:pardon').ok; })(),
      noble_rank: decks(t => setMeter(t, 'noble_rank', 1), 'threat:knight'),
      social_class: decks(t => setMeter(t, 'social_class', 5), 'class:high'),
      reputation: decks(t => setMeter(t, 'reputation', 80, 'vale'), 'rep:beloved'),
      guild_rank: (() => { const t = hero({ seed: 12 }); const b = standingView(t).upkeep.nextClassAt!; setMeter(t, 'guild_rank', 6, 'x'); return standingView(t).upkeep.nextClassAt! < b; })(),
      legacy: (() => { const t = hero({ seed: 13 }); fx(t, [{ op: 'feat', id: 'jailbreak' }]); return getMeter(t, 'legacy') > 0; })(),
    };
    expect(Object.entries(checks).filter(([, v]) => !v)).toEqual([]);
    expect(Object.keys(checks)).toHaveLength(12);
  });
});

describe('determinism & view', () => {
  it('same seed and actions give the same state', () => {
    const play = () => {
      world();
      const s = hero({ seed: 99 });
      setMeter(s, 'infamy', 70); setMeter(s, 'noble_rank', 2); s.gold = 500;
      for (let i = 0; i < 12; i++) { s.pending = undefined; s.queue = []; doAction(s, 'rest'); season(s); }
      return JSON.stringify({ sys: s.sys, meters: s.meters, gold: s.gold, rng: s.rng });
    };
    expect(play()).toBe(play());
  });
  it('standingView summarizes for the UI', () => {
    const s = hero();
    setMeter(s, 'noble_rank', 1);
    const v = standingView(s);
    expect(v.noble.name).toBe('Knight');
    expect(v.titles[0].id).toBe('wanderer');
    expect(v.noble.influencePerSeason).toBe(2);
    expect(v.nextTitles.some(t => t.id === 'adventurer')).toBe(true);
  });
});
