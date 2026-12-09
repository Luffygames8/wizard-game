import { it, expect, beforeEach, describe } from 'vitest';
import { setup, run } from '../../core/__tests__/fixture';
import { registerContent, validateContent, all } from '../../core/db';
import { applyEffects, newCtx } from '../../core/effects';
import { evalCond } from '../../core/conditions';
import { doAction, actionView, afterChange } from '../../core/actions';
import { spendTime } from '../../core/clock';
import { sourceBonus, oddsView } from '../../core/checks';
import { capabilityOptions, requirementOptions } from '../../core/capabilities';
import { COMBAT } from '../../core/combat';
import { xpToNext, track } from '../../core/progress';
import { registerModProvider } from '../../core/registry';
import type { Effect } from '../../data/schemas';
import magicContent, { EDGES } from '../../data/magic/schools.content';
import {
  install, canStartSchool, schoolRank, schoolTrack, knownSchools, maxRankFor, keyOf, ms, practiceCost, breakthroughPlan, trialOdds, rankBonus,
} from './index';

const fx = (s: ReturnType<typeof run>, effs: object[]) => applyEffects(s, effs as Effect[], newCtx());
const learn = (s: ReturnType<typeof run>, school: string, rank = 1) => fx(s, [{ op: 'learnSchool', school, rank }]);
/** make a school's track ready for the breakthrough into rank+1 */
const makeReady = (s: ReturnType<typeof run>, school: string) => { const t = schoolTrack(s, school)!; t.ready = true; t.xp = xpToNext(s, t); };

beforeEach(() => {
  setup();
  install();
  for (const p of magicContent) registerContent(p.type, p.items, 'magic');
  // our copy of Agent A's 'magic' power system (A ships the real one)
  registerContent('powerSystem', [{
    id: 'magic', name: 'Magic', desc: 'd', resource: { id: 'mana', name: 'Mana', color: '#69f', regenPerSeason: 25, regenOnRest: 15 },
    scope: 'perSchool', ranks: ['Untrained', 'Novice', 'Apprentice', 'Adept', 'Expert', 'Master', 'Grandmaster', 'Archmage'],
    xpBase: 110, rankCurve: [0.5, 1, 1.6, 2.6, 4, 6, 8.5], breakthroughAt: [3, 4, 5, 6, 7],
    sources: [
      { id: 'study', name: 'Study', xp: 10, seasonCap: 20 }, { id: 'practice', name: 'Practice', xp: 15, seasonCap: 30 },
      { id: 'combat', name: 'Combat', xp: 20, seasonCap: 40 }, { id: 'mentor', name: 'Mentor', xp: 30, seasonCap: 40 },
      { id: 'contract', name: 'Contract', xp: 20, seasonCap: 30 }, { id: 'tome', name: 'Tome', xp: 60, seasonCap: 60 },
    ], crossTrainCap: 3,
  }]);
  registerContent('class', [{ id: 'mage', name: 'Mage', desc: 'd', powerSystem: 'magic', attrs: { intellect: 9, willpower: 8 }, resources: { health: 60, stamina: 50, sanity: 70, mana: 100 }, beastSlots: 1, strengths: ['m'], weaknesses: ['w'], winPath: 'archmage' }]);
  registerContent('race', [{ id: 'dragonkin', name: 'Dragonkin', desc: 'd', lifespan: 120, trait: { name: 'Scaled', desc: 'd' }, affinities: { dragon: 2, fire: 1 } }]);
  registerContent('spell', [
    { id: 'veil_of_life', school: 'illusion', rank: 2, name: 'Veil of Life', desc: 'd', kind: 'utility', cost: 8, power: 0, utility: { desc: 'Pass as living.', tag: 'veil' } },
    { id: 'blink', school: 'space', rank: 2, name: 'Blink', desc: 'd', kind: 'utility', cost: 10, power: 0, utility: { desc: 'Escape.', tag: 'blink' } },
    { id: 'rewind', school: 'time', rank: 5, name: 'Rewind', desc: 'd', kind: 'utility', cost: 30, power: 0, utility: { desc: 'Undo.', tag: 'rewind' } },
    { id: 'mend', school: 'healing', rank: 1, name: 'Mend', desc: 'd', kind: 'heal', cost: 6, power: 10 },
    { id: 'glow', school: 'light', rank: 1, name: 'Glow', desc: 'd', kind: 'utility', cost: 2, power: 0, utility: { desc: 'Light.', tag: 'light' } },
  ], 'test');
  registerContent('item', [
    { id: 'fire_primer', name: 'Fire Primer', desc: 'd', kind: 'tome', value: 30, rarity: 'uncommon', tags: ['tome:fire', 'spell:kindle'] },
    { id: 'salts', name: 'Salts', desc: 'd', kind: 'catalyst', value: 5, tags: ['reagent'] },
  ], 'test');
});
const mage = (o: object = {}) => run({ class: 'mage', race: 'dwarf', ...o }); // dwarf: no XP modifiers

describe('content', () => {
  it('ships 30 valid schools in the right tiers with a bidirectional, connected affinity web', () => {
    const schools = all('school');
    expect(schools).toHaveLength(30);
    const byTier = [1, 2, 3, 4, 5].map(t => schools.filter(x => x.tier === t).map(x => x.id).sort());
    expect(byTier.map(x => x.length)).toEqual([4, 8, 8, 6, 4]);
    expect(byTier[2]).toContain('warding');
    expect(byTier[3]).toEqual(expect.arrayContaining(['dragon', 'spirit']));
    for (const sc of schools) {
      expect(sc.adjacent.length).toBeGreaterThan(0);
      for (const a of sc.adjacent) expect(all('school').find(x => x.id === a)?.adjacent).toContain(sc.id);
      expect(sc.backlash.length).toBeGreaterThanOrEqual(1); expect(sc.backlash.length).toBeLessThanOrEqual(3);
      const kills = sc.backlash.some(o => o.effects.some(e => e.op === 'lose'));
      expect(kills).toBe(sc.tier >= 4);
    }
    // spec chains
    for (const chain of [['earth', 'metal', 'gravity', 'space', 'void'], ['water', 'ice', 'time'], ['light', 'healing', 'spirit', 'fate'], ['shadow', 'blood', 'necromancy', 'curse'], ['enchantment', 'warding', 'runecraft']])
      for (let i = 1; i < chain.length; i++) expect(EDGES.some(([a, b]) => (a === chain[i - 1] && b === chain[i]) || (b === chain[i - 1] && a === chain[i]))).toBe(true);
    // every non-exclusive school is reachable from Tier 1 through the web
    const seen = new Set(['fire', 'water', 'earth', 'air']); const q = [...seen];
    while (q.length) { const cur = q.shift(); for (const n of all('school').find(x => x.id === cur)!.adjacent) if (n !== 'dragon' && !seen.has(n)) { seen.add(n); q.push(n); } }
    expect(seen.size).toBe(29);
    expect(all('spell').filter(sp => ['fire', 'water', 'earth', 'air'].includes(sp.school) && !['mend'].includes(sp.id)).length).toBe(8);
    const issues = validateContent().filter(i => ['school', 'spell', 'injury'].includes(i.type));
    expect(issues).toEqual([]);
  });
});

describe('ops and conditions', () => {
  it('learnSchool / school / anySchool / tier XP scaling', () => {
    const s = mage();
    expect(evalCond(s, { school: { id: '*' } })).toBe(false);
    learn(s, 'fire'); learn(s, 'time', 2);
    expect(evalCond(s, { school: { id: 'fire' } })).toBe(true);
    expect(evalCond(s, { school: { id: 'fire', rank: 2 } })).toBe(false);
    expect(evalCond(s, { anySchool: { tier: 5, rank: 2 } })).toBe(true);
    expect(evalCond(s, { anySchool: { tier: 5, rank: 3 } })).toBe(false);
    const f = schoolTrack(s, 'fire')!, t = schoolTrack(s, 'time')!;
    expect(t.mult).toBe(7); expect(f.mult).toBe(1);
    expect(xpToNext(s, { ...t, rank: 1 })).toBe(xpToNext(s, { ...f, rank: 1 }) * 7);
    learn(s, 'lightning'); learn(s, 'metal'); learn(s, 'gravity');
    expect([1, 2, 3, 4].map(tier => schoolTrack(s, ['fire', 'lightning', 'metal', 'gravity'][tier - 1])!.mult)).toEqual([1, 1.6, 2.5, 4]);
    // learnSchool never lowers a rank
    learn(s, 'time', 1); expect(schoolRank(s, 'time')).toBe(2);
  });

  it('schoolXp: named school, "*" = best usable, season caps per source, contract source', () => {
    const s = mage();
    learn(s, 'fire', 1); learn(s, 'water', 2);
    fx(s, [{ op: 'schoolXp', school: '*', amount: 15, source: 'practice' }]);
    expect(schoolTrack(s, 'water')!.xp).toBe(15);
    fx(s, [{ op: 'schoolXp', school: 'water', amount: 100, source: 'practice' }]);
    expect(schoolTrack(s, 'water')!.xp).toBe(30); // practice cap 30 / season
    fx(s, [{ op: 'schoolXp', school: 'water', amount: 100, source: 'contract' }]);
    expect(schoolTrack(s, 'water')!.xp).toBe(60);
    // a school awaiting a breakthrough is skipped by "*"
    makeReady(s, 'water');
    fx(s, [{ op: 'schoolXp', school: '*', amount: 10 }]);
    expect(schoolTrack(s, 'fire')!.xp).toBe(10);
    // unknown school: no-op
    fx(s, [{ op: 'schoolXp', school: 'void', amount: 10 }]);
    expect(schoolTrack(s, 'void')).toBeUndefined();
  });

  it('spells unlock with rank; learnSpell grants one rank early; spell cond accepts ids and tags', () => {
    const s = mage();
    learn(s, 'fire', 1);
    expect(evalCond(s, { spell: 'ember_bolt' })).toBe(true);
    expect(evalCond(s, { spell: 'kindle' })).toBe(false);
    expect(evalCond(s, { spell: 'tag:light' })).toBe(false);
    fx(s, [{ op: 'learnSpell', spell: 'kindle' }]);
    expect(evalCond(s, { spell: 'kindle' })).toBe(true);
    expect(evalCond(s, { spell: 'tag:light' })).toBe(true);
    fx(s, [{ op: 'learnSpell', spell: 'rewind' }]); // no Time school → not usable
    expect(evalCond(s, { spell: 'rewind' })).toBe(false);
    learn(s, 'air', 2);
    expect(evalCond(s, { spell: 'featherfall' })).toBe(true);
  });
});

describe('school-start rule', () => {
  it('needs an adjacent school at Adept, or a grant', () => {
    const s = mage();
    learn(s, 'earth', 2);
    expect(canStartSchool(s, 'metal')).toMatch(/Adept/);
    expect(actionView(s, 'magic_begin', { school: 'metal' }).ok).toBe(false);
    learn(s, 'earth', 3);
    expect(canStartSchool(s, 'metal')).toBe(true);
    expect(canStartSchool(s, 'gravity')).not.toBe(true); // two steps away
    s.gold = 100;
    expect(doAction(s, 'magic_begin', { school: 'metal' }).ok).toBe(true);
    expect(schoolRank(s, 'metal')).toBe(0); // Untrained; must study up
    expect(evalCond(s, { school: { id: 'metal' } })).toBe(false);
    expect(s.gold).toBe(70);
    expect(canStartSchool(s, 'metal')).toBe('Already studied');
    // background/talent flag grants access
    s.flags['magic:access:void'] = true;
    expect(canStartSchool(s, 'void')).toBe(true);
  });

  it('Dragon is exclusive to dragonkin / dragon-bonded even when adjacent', () => {
    const s = mage();
    learn(s, 'fire', 3);
    expect(canStartSchool(s, 'dragon')).not.toBe(true);
    learn(s, 'dragon');
    expect(schoolTrack(s, 'dragon')).toBeUndefined();
    s.flags.dragon_bonded = true;
    expect(canStartSchool(s, 'dragon')).toBe(true);
    const d = mage({ race: 'dragonkin' });
    expect(canStartSchool(d, 'dragon')).toBe(true);
    expect(canStartSchool(d, 'fire')).toBe(true); // affinity ≥ 1 grants
    expect(maxRankFor(d, 'dragon')).toBe(7);       // affinity 2: +1 over the Tier 4 base
  });

  it('max reachable rank per tier: base, talent mods, flags', () => {
    const s = mage();
    expect(maxRankFor(s, 'fire')).toBe(7);
    expect(maxRankFor(s, 'time')).toBe(6);
    registerModProvider('test', () => [{ target: 'magic:maxRank:t5', add: 1 }, { target: 'magic:maxRank:fire', add: -2 }]);
    expect(maxRankFor(s, 'time')).toBe(7);
    expect(maxRankFor(s, 'fire')).toBe(5);
    s.flags['magic:cap:fire'] = 1;
    expect(maxRankFor(s, 'fire')).toBe(6);
    learn(s, 'fire', 7);
    expect(schoolRank(s, 'fire')).toBe(6); // learnSchool respects the cap
    expect(track(s, keyOf('fire'))!.maxRank).toBe(6);
  });
});

describe('breakthroughs', () => {
  it('multi-step: guide → reagents → trial; success ranks up and gives Prestige', () => {
    const s = mage(); s.gold = 1000;
    learn(s, 'fire', 2);
    expect(actionView(s, 'magic_breakthrough').why).toBe('hidden');
    makeReady(s, 'fire');
    registerModProvider('test', () => [{ target: 'check:breakthrough', add: 50 }]);
    expect(breakthroughPlan(s, 'fire')!.step).toBe('guide');
    expect(doAction(s, 'magic_breakthrough', { school: 'fire', via: 'teacher' }).ok).toBe(true);
    expect(s.gold).toBe(1000 - 75);
    expect(ms(s).trials.fire.step).toBe('reagents');
    s.inventory.push({ id: 'salts', qty: 1 });
    expect(doAction(s, 'magic_breakthrough', { school: 'fire' }).ok).toBe(true); // uses the reagent item
    expect(s.inventory.find(i => i.id === 'salts')).toBeUndefined();
    expect(ms(s).trials.fire).toEqual({ step: 'trial', prep: 3 });
    expect(doAction(s, 'magic_breakthrough', { school: 'fire' }).ok).toBe(true);
    expect(schoolRank(s, 'fire')).toBe(3);
    expect(schoolTrack(s, 'fire')!.ready).toBe(false);
    expect(s.meters.prestige).toBeGreaterThan(0);
    expect(ms(s).trials.fire).toBeUndefined();
  });

  it('failure applies backlash and costs progress; one trial per season', () => {
    const s = mage(); s.gold = 1000;
    learn(s, 'fire', 2); makeReady(s, 'fire');
    registerModProvider('test', () => [{ target: 'check:breakthrough', add: -60 }]);
    doAction(s, 'magic_breakthrough', { school: 'fire' }); doAction(s, 'magic_breakthrough', { school: 'fire' });
    const hp = s.res.health.cur;
    expect(doAction(s, 'magic_breakthrough', { school: 'fire' }).ok).toBe(true);
    expect(schoolRank(s, 'fire')).toBe(2);
    const t = schoolTrack(s, 'fire')!;
    expect(t.ready).toBe(false);
    expect(t.xp).toBe(Math.floor(xpToNext(s, t) * 0.6));
    expect(s.res.health.cur).toBeLessThan(hp);
    // once per season
    makeReady(s, 'fire'); ms(s).trials.fire = { step: 'trial', prep: 0 };
    expect(actionView(s, 'magic_breakthrough', { school: 'fire' }).ok).toBe(false);
    spendTime(s, 4);
    expect(actionView(s, 'magic_breakthrough', { school: 'fire' }).ok).toBe(true);
  });

  it('failed Tier 5 breakthroughs can kill; Tier 1 never does', () => {
    let deaths = 0, t1Deaths = 0;
    for (let seed = 1; seed <= 40; seed++) {
      for (const school of ['time', 'fire']) {
        setupFailing();
        const s = mage({ seed }); s.gold = 99999;
        learn(s, school, 2); makeReady(s, school);
        for (let i = 0; i < 3; i++) doAction(s, 'magic_breakthrough', { school });
        if (s.status === 'ended') { if (school === 'time') deaths++; else t1Deaths++; expect(s.result?.cause).toBe('death'); }
      }
    }
    expect(deaths).toBeGreaterThan(0);
    expect(t1Deaths).toBe(0);
  });
});
let failingInstalled = false;
function setupFailing() { if (!failingInstalled) { registerModProvider('fail', () => [{ target: 'check:breakthrough', add: -60 }]); failingInstalled = true; } }
beforeEach(() => { failingInstalled = false; });

describe('checks, odds, capabilities', () => {
  it('check provider scales with rank; "*" = best; minRank', () => {
    const s = mage();
    expect(sourceBonus(s, { school: 'fire' })).toBeNull();
    learn(s, 'fire', 1); learn(s, 'water', 5);
    expect(sourceBonus(s, { school: 'fire' })).toBe(rankBonus(1));
    expect(sourceBonus(s, { school: '*' })).toBe(rankBonus(5));
    expect(sourceBonus(s, { school: 'fire', minRank: 2 })).toBeNull();
    expect([1, 2, 3, 4, 5, 6, 7].map(rankBonus)).toEqual([3, 4, 6, 7, 9, 10, 12]);
  });

  it('Divination at Adept reveals exact odds (checks and breakthrough trials)', () => {
    const s = mage();
    const check = { dc: 14, using: [{ attr: 'willpower' as const }] };
    expect(oddsView(s, check).mode).toBe('band');
    learn(s, 'divination', 2);
    expect(oddsView(s, check).mode).toBe('band');
    learn(s, 'divination', 3);
    expect(oddsView(s, check).mode).toBe('exact');
    expect(oddsView(s, check).text).toMatch(/%$/);
    learn(s, 'fire', 2); makeReady(s, 'fire');
    expect(trialOdds(s, 'fire').mode).toBe('exact');
  });

  it('capabilities list EVERY qualifying school, not just the latest', () => {
    const s = mage();
    learn(s, 'earth', 4); learn(s, 'fire', 3); learn(s, 'air', 1); learn(s, 'metal', 3);
    const ids = capabilityOptions(s, { school: '*', rank: 3 }).map(o => o.id).sort();
    expect(ids).toEqual(['school:earth', 'school:fire', 'school:metal']);
    learn(s, 'water', 1); // learning a new school must not hide the old ones
    expect(capabilityOptions(s, { school: '*', rank: 3 })).toHaveLength(3);
    expect(capabilityOptions(s, { school: 'earth', rank: 3 }).map(o => o.id)).toEqual(['school:earth']);
    expect(capabilityOptions(s, { school: 'air', rank: 3 })).toEqual([]);
    expect(capabilityOptions(s, { schoolTier: 3, rank: 2 }).map(o => o.id)).toEqual(['school:metal']);
    expect(capabilityOptions(s, { schoolTier: 1, rank: 3 })).toHaveLength(3);
    const opt = capabilityOptions(s, { school: 'earth', rank: 3 })[0];
    expect(opt).toMatchObject({ system: 'magic', bonus: rankBonus(4) });
    learn(s, 'light', 1);
    expect(capabilityOptions(s, { spellTag: 'light' }).map(o => o.id).sort()).toEqual(['spell:glow', 'spell:kindle']);
    learn(s, 'fire', 3);
    expect(requirementOptions(s, [{ spellTag: 'light' }, { school: 'earth', rank: 4 }]).map(o => o.id).sort()).toEqual(['school:earth', 'spell:glow', 'spell:kindle']);
  });
});

describe('combat', () => {
  it('a wand user and a tome user have different combat options with the same spells (§6.22)', () => {
    const p = COMBAT.find(c => c.id === 'magic')!;
    const ids = (kind?: string) => { const s = mage(); learn(s, 'fire', 2); if (kind) s.flags.weapon_type = kind; return p.options!(s, { enemy: 'wolf', chosen: [] }); };
    const bare = ids(), wand = ids('wand'), tome = ids('tome');
    const bolt = bare.find(o => o.id === 'spell:ember_bolt')!;
    const snap = wand.find(o => o.id === 'wand:ember_bolt')!, read = tome.find(o => o.id === 'tome:ember_bolt')!;
    expect(bare.some(o => o.id.startsWith('wand:') || o.id.startsWith('tome:'))).toBe(false);
    expect(snap.power).toBeLessThan(bolt.power); expect(snap.cost).toEqual([{ op: 'res', id: 'mana', amount: -3 }]);
    expect(read.power).toBeGreaterThan(bolt.power); expect(read.cost).toEqual([{ op: 'res', id: 'mana', amount: -8 }]);
    expect(wand.some(o => o.id.startsWith('tome:'))).toBe(false); expect(tome.some(o => o.id.startsWith('wand:'))).toBe(false);
    expect(tome.find(o => o.id === 'tome:kindle')).toBeUndefined(); // only attack spells change
  });
  it('offers spells with mana costs; use grants combat XP; win bonus after the fight', () => {
    const s = mage();
    learn(s, 'fire', 2);
    const p = COMBAT.find(c => c.id === 'magic')!;
    const opts = p.options!(s, { enemy: 'wolf', chosen: [] });
    const bolt = opts.find(o => o.id === 'spell:ember_bolt')!;
    expect(bolt).toMatchObject({ kind: 'attack', element: 'fire', cost: [{ op: 'res', id: 'mana', amount: -5 }] });
    expect(bolt.power).toBe(Math.round(8 * 1.15));
    expect(opts.find(o => o.id === 'spell:kindle')?.kind).toBe('utility');
    p.onUse!(s, 'spell:ember_bolt', newCtx());
    expect(schoolTrack(s, 'fire')!.xp).toBe(20);
    p.after!(s, { won: true, fled: false, rounds: 3, enemy: 'wolf', usedOptions: ['spell:ember_bolt'], alliesDown: [], damageTaken: 0 }, newCtx());
    expect(schoolTrack(s, 'fire')!.xp).toBe(30);
    expect(ms(s).fightUsed).toEqual([]);
    s.res.mana.cur = 3;
    expect(p.options!(s, { enemy: 'wolf', chosen: [] }).find(o => o.id === 'spell:ember_bolt')).toBeUndefined();
    expect(p.stats!(s)).toMatchObject({ atk: 2 });
  });
});

describe('actions', () => {
  it('study, practice, season of study, mentor, tome', () => {
    const s = mage(); s.gold = 500;
    expect(actionView(s, 'magic_study').why).toBe('hidden');
    learn(s, 'fire', 1);
    expect(doAction(s, 'magic_study', { school: 'fire' }).ok).toBe(true);
    expect(schoolTrack(s, 'fire')!.xp).toBe(10);
    expect(s.res.stamina.cur).toBe(45);
    const m = s.res.mana.cur;
    doAction(s, 'magic_practice', { school: 'fire' });
    expect(s.res.mana.cur).toBeLessThanOrEqual(m - practiceCost('fire'));
    spendTime(s, 4 - s.clock.slot);
    const before = schoolTrack(s, 'fire')!.xp + 1000 * schoolRank(s, 'fire');
    expect(doAction(s, 'magic_meditate', { school: 'fire' }).ok).toBe(true);
    expect(s.clock.slot).toBe(0);
    expect(schoolTrack(s, 'fire')!.xp + 1000 * schoolRank(s, 'fire')).toBeGreaterThan(before);
    // mentor: none here, then a friendly NPC with the skill
    expect(actionView(s, 'magic_mentor', { school: 'fire' }).ok).toBe(false);
    s.npcs.n1 = { id: 'n1', name: 'Old Magda', race: 'human', role: 'mage', location: 'town', morality: 0, honor: 0, skills: { 'school:fire': 5 }, values: [], personality: [], likes: [], alive: true, generated: true, seed: 1 };
    s.relations.n1 = { value: 30, loyalty: 0, lastTurn: 0, tags: [] };
    const xp = schoolTrack(s, 'fire')!.xp, rk = schoolRank(s, 'fire');
    expect(doAction(s, 'magic_mentor', { school: 'fire' }).ok).toBe(true);
    expect(s.relations.n1.value).toBe(28);
    expect(schoolTrack(s, 'fire')!.xp > xp || schoolRank(s, 'fire') > rk).toBe(true);
    // tome: one-time, grants its spell
    s.inventory.push({ id: 'fire_primer', qty: 1 });
    expect(doAction(s, 'magic_read_tome', { item: 'fire_primer' }).ok).toBe(true);
    expect(ms(s).granted).toContain('kindle');
    expect(actionView(s, 'magic_read_tome', { item: 'fire_primer' }).why).toMatch(/already/);
  });

  it('cast: heal, veil flag (expires at season end) for undead surface travel', () => {
    const s = mage();
    learn(s, 'illusion', 2); learn(s, 'healing', 1);
    s.res.health.cur = 20;
    expect(doAction(s, 'magic_cast', { spell: 'mend' }).ok).toBe(true);
    expect(s.res.health.cur).toBe(30);
    expect(doAction(s, 'magic_cast', { spell: 'veil_of_life' }).ok).toBe(true);
    expect(s.flags.veil).toBe(true);
    expect(s.flags['spell:veil']).toBe(true);
    spendTime(s, 4);
    expect(s.flags.veil).toBeUndefined();
    // a veil flag set by someone else is not cleared
    s.flags.veil = true;
    doAction(s, 'magic_cast', { spell: 'veil_of_life' }); spendTime(s, 4);
    expect(s.flags.veil).toBe(true);
  });

  it('rewind undoes the last action once per year', () => {
    const s = mage(); s.gold = 100;
    learn(s, 'time', 5);
    afterChange(s); // snapshot baseline
    s.res.mana.cur = 100;
    afterChange(s);
    expect(actionView(s, 'magic_cast', { spell: 'rewind' }).ok).toBe(true);
    s.gold = 0; afterChange(s); // the "mistake"
    expect(doAction(s, 'magic_cast', { spell: 'rewind' }).ok).toBe(true);
    expect(s.gold).toBe(100);
    expect(s.res.mana.cur).toBe(70);
    afterChange(s); afterChange(s);
    expect(actionView(s, 'magic_cast', { spell: 'rewind' }).why).toMatch(/already/);
  });
});

describe('anti-grind and determinism', () => {
  it('repeating practice gives diminishing XP while still costing mana; caps stop a season of grinding', () => {
    const s = mage();
    learn(s, 'fire', 4); // rank 4 → large xpToNext, no rank-ups to muddy totals
    s.res.mana.max = 1000; s.res.mana.cur = 1000;
    const gains: number[] = [];
    for (let i = 0; i < 5; i++) {
      const before = schoolTrack(s, 'fire')!.xp;
      if (s.clock.slot === 0 && i > 0) s.caps = {}; // isolate the repeat curve from the season cap
      doAction(s, 'magic_study', { school: 'fire' });
      gains.push(schoolTrack(s, 'fire')!.xp - before);
    }
    expect(gains[0]).toBeGreaterThan(gains[3]);
    expect(gains[4]).toBeLessThanOrEqual(1);
    // per-season cap on practice
    const s2 = mage({ seed: 7 }); learn(s2, 'water', 4); s2.res.mana.max = 1000; s2.res.mana.cur = 1000;
    fx(s2, [{ op: 'schoolXp', school: 'water', amount: 1000, source: 'practice' }]);
    expect(schoolTrack(s2, 'water')!.xp).toBe(30);
    const m = s2.res.mana.cur;
    doAction(s2, 'magic_practice', { school: 'water' });
    expect(s2.res.mana.cur).toBeLessThan(m); // still costs mana with nothing gained
    expect(schoolTrack(s2, 'water')!.xp).toBe(30);
  });

  it('same seed, same actions → same results', () => {
    const play = () => {
      const s = mage({ seed: 99 }); s.gold = 1000;
      learn(s, 'fire', 2);
      for (let i = 0; i < 12; i++) doAction(s, i % 2 ? 'magic_practice' : 'magic_study', { school: 'fire' });
      makeReady(s, 'fire');
      for (let i = 0; i < 3; i++) doAction(s, 'magic_breakthrough', { school: 'fire' });
      return JSON.stringify({ t: knownSchools(s).map(k => [k.id, k.rank, k.track.xp]), res: s.res, rng: s.rng });
    };
    expect(play()).toBe(play());
  });
});
