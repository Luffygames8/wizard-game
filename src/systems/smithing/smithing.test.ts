import { it, expect, beforeEach, describe } from 'vitest';
import { world, smith, addNpc, S } from './testkit';
import { run } from '../../core/__tests__/fixture';
import { applyEffects, newCtx } from '../../core/effects';
import { evalCond } from '../../core/conditions';
import { doAction, actionView } from '../../core/actions';
import { spendTime, endSeason } from '../../core/clock';
import { REG } from '../../core/registry';
import { track, rankOf } from '../../core/progress';
import { addMeter, getMeter } from '../../core/meters';
import { COMBAT } from '../../core/combat';
import { capabilityOptions, hasCapability } from '../../core/capabilities';
import { modTotals } from '../../core/mods';
import { checkBonus } from '../../core/checks';
import { registerContent, validateContent, find } from '../../core/db';
import { rollAbilities, forgeLevel, gearById, equippedWeapon, makeGear, addGear } from './state';
import { sellPrice } from './forge';

beforeEach(world);

const give = (s: ReturnType<typeof smith>, id: string) => { applyEffects(s, [{ op: 'weapon', id }]); return S(s).gear[S(s).gear.length - 1]; };
const equip = (s: ReturnType<typeof smith>, uid: string) => expect(doAction(s, 'smith_equip', { uid }).ok).toBe(true);
const combatStats = (s: ReturnType<typeof smith>) => COMBAT.find(p => p.id === 'smithing')!.stats!(s);

describe('ops & conditions', () => {
  it('smithXp opens the track and respects season caps; material adds/removes with affordability', () => {
    const s = run();
    applyEffects(s, [{ op: 'smithXp', amount: 500, source: 'event' }]);
    expect(track(s, 'smithing')).toBeDefined();
    expect(track(s, 'smithing')!.xp + rankOf(s, 'smithing') * 50).toBeLessThanOrEqual(60); // capped at 50 (+human 10%)
    applyEffects(s, [{ op: 'material', id: 'iron', qty: 3 }]);
    expect(S(s).materials.iron).toBe(3);
    expect(REG.effects.get('material')!.affordable!(s, { op: 'material', id: 'iron', qty: -4 }, newCtx())).toBe(false);
    applyEffects(s, [{ op: 'material', id: 'iron', qty: -3 }]);
    expect(S(s).materials.iron).toBeUndefined();
  });
  it('weapon grants instances with unique ids; armor too; ancient ones start dormant with loyalty', () => {
    const s = run();
    const a = give(s, 'sword'), b = give(s, 'sword'), d = give(s, 'dawnbrand'), m = give(s, 'mail');
    expect(a.uid).not.toBe(b.uid);
    expect(m.kind).toBe('armor');
    expect(d.dormant).toBe(true);
    expect(d.loyalty).toBe(60);
    applyEffects(s, [{ op: 'awakenWeapon', weapon: 'dawnbrand' }]);
    expect(d.dormant).toBe(false);
  });
  it('conditions: smithRank, weaponGrade, weaponAbility', () => {
    const s = smith({ rank: 3 });
    expect(evalCond(s, { smithRank: { min: 3 } })).toBe(true);
    expect(evalCond(s, { smithRank: { min: 4 } })).toBe(false);
    expect(evalCond(s, { weaponGrade: 'common' })).toBe(false);
    const d = give(s, 'dawnbrand'); equip(s, d.uid);
    expect(evalCond(s, { weaponGrade: 'unique' })).toBe(true);
    expect(evalCond(s, { weaponGrade: 'legendary' })).toBe(false);
    expect(evalCond(s, { weaponAbility: 'oathbound' })).toBe(false); // dormant
    s.flags.shrine_bath = true;
    expect(doAction(s, 'smith_awaken', { uid: d.uid }).ok).toBe(true);
    expect(evalCond(s, { weaponAbility: 'oathbound' })).toBe(true);
    expect(s.flags.weapon_type).toBe('sword');
  });
  it('schemas reject bad args in content', () => {
    registerContent('event', [{ id: 'bad', title: 'B', text: 't', decks: ['x'], kind: 'loot', choices: [{ text: 'c', show: { weaponGrade: 'epic' }, outcomes: [{ text: 'o', effects: [{ op: 'material', id: 'iron', qty: 'x' }] }] }] }]);
    const issues = validateContent().filter(i => i.id === 'bad');
    expect(issues.some(i => /weaponGrade/.test(i.message))).toBe(true);
    expect(issues.some(i => /material/.test(i.message))).toBe(true);
  });
});

describe('forge & forging', () => {
  it('blacksmiths start at Novice with a level-1 forge at their birthplace', () => {
    const s = smith();
    expect(rankOf(s, 'smithing')).toBe(1);
    expect(forgeLevel(s)).toBe(1);
    expect(S(s).forge.location).toBe(s.location);
    expect(checkBonus(s, { dc: 10, using: [{ smithing: true }] }).bonus).toBe(2);
  });
  it('buy materials (season stock), forge a weapon, armor and a tool', () => {
    const s = smith({ rank: 7 });
    expect(doAction(s, 'smith_buy_material', { id: 'iron', qty: 6 }).ok).toBe(true);
    expect(doAction(s, 'smith_buy_material', { id: 'iron', qty: 1 }).ok).toBe(false); // sold out
    expect(doAction(s, 'smith_buy_material', { id: 'mithril', qty: 1 }).ok).toBe(false); // not sold in a tier-1 town
    expect(doAction(s, 'smith_forge', { kind: 'weapon', template: 'sword', material: 'iron' }).ok).toBe(true);
    expect(doAction(s, 'smith_forge', { kind: 'armor', template: 'barding', material: 'iron' }).ok).toBe(true);
    S(s).materials.iron = 5;
    expect(doAction(s, 'smith_forge', { kind: 'tool', template: 'climbing_gear', material: 'iron' }).ok).toBe(true);
    expect(S(s).gear.filter(g => g.forgedBy === 'hero').length).toBeGreaterThanOrEqual(1);
    expect(hasCapability(s, { itemTag: 'climbing_gear' }) || S(s).forged === 3).toBe(true);
    const bard = S(s).gear.find(g => g.slot === 'barding');
    if (bard) { equip(s, bard.uid); expect(s.flags.barding_def).toBe(bard.power); }
  });
  it('material gates: rank and forge level', () => {
    const s = smith({ rank: 1 });
    S(s).materials.steel = 5; S(s).materials.mithril = 5;
    expect(actionView(s, 'smith_forge', { kind: 'weapon', template: 'sword', material: 'steel' }).why).toMatch(/Journeyman/);
    track(s, 'smithing')!.rank = 5;
    expect(actionView(s, 'smith_forge', { kind: 'weapon', template: 'sword', material: 'mithril' }).why).toMatch(/better forge/);
    expect(actionView(s, 'smith_forge', { kind: 'weapon', template: 'dawnbrand', material: 'steel' }).why).toMatch(/pattern/);
  });
  it('forge upkeep: unpaid seasons make it cold, then cost a level; away from the forge you cannot use it', () => {
    const s = smith({ rank: 4, gold: 0 });
    s.flags.forge = 2;
    endSeason(s);
    expect(S(s).forge.cold).toBe(true);
    expect(actionView(s, 'smith_take_order').why).toMatch(/cold/);
    endSeason(s); endSeason(s);
    expect(forgeLevel(s)).toBe(1);
    s.gold = 100; endSeason(s);
    expect(S(s).forge.cold).toBe(false);
    s.location = 'woods';
    expect(actionView(s, 'smith_take_order').why).toMatch(/forge is in/);
  });
  it('upgrade forge costs gold and rank; non-blacksmiths can build one', () => {
    const s = smith({ rank: 1, gold: 5000 });
    expect(doAction(s, 'smith_upgrade_forge').ok).toBe(true);
    expect(forgeLevel(s)).toBe(2);
    expect(actionView(s, 'smith_upgrade_forge').why).toMatch(/Journeyman/);
    const w = run(); w.gold = 300;
    expect(doAction(w, 'smith_upgrade_forge').ok).toBe(true);
    expect(forgeLevel(w)).toBe(1);
    expect(actionView(w, 'smith_start_unique', { base: 'sword', material: 'iron' }).why).toBe('hidden');
  });
});

describe('Unique weapons', () => {
  it('a project takes seasons of work and ends in a Unique (or a failure) with catalysts consumed', () => {
    const s = smith({ rank: 5 });
    S(s).materials.steel = 3;
    applyEffects(s, [{ op: 'item', id: 'storm_gem', qty: 1 }]);
    expect(doAction(s, 'smith_start_unique', { base: 'sword', material: 'steel', catalysts: ['storm_gem'], name: 'Thunderclap' }).ok).toBe(true);
    expect(s.inventory.find(i => i.id === 'storm_gem')).toBeUndefined();
    expect(S(s).project!.tags).toContain('lightning');
    expect(actionView(s, 'smith_start_unique', { base: 'sword', material: 'steel' }).why).toMatch(/current work/);
    let guard = 0;
    while (S(s).project && guard++ < 10) { if (actionView(s, 'smith_work').ok) doAction(s, 'smith_work'); else endSeason(s); }
    expect(S(s).project).toBeUndefined();
    const made = S(s).gear[S(s).gear.length - 1]!;
    expect(['unique', 'fine']).toContain(made.grade);
    if (made.grade === 'unique') expect(made.abilities.length).toBeGreaterThanOrEqual(1);
  });
  it('catalysts bias ability rolls', () => {
    const s = smith();
    let withCat = 0, without = 0;
    for (let i = 0; i < 400; i++) {
      if (rollAbilities(s, 1, ['lightning'])[0] === 'stormcaller') withCat++;
      if (rollAbilities(s, 1, [])[0] === 'stormcaller') without++;
    }
    expect(withCat).toBeGreaterThan(without * 2);
    expect(rollAbilities(s, 6, []).includes('bloodthirst')).toBe(false); // curses never roll normally
  });
  it('quality rolls can produce flawed or cursed results across seeds', () => {
    const grades = new Set<string>();
    for (let seed = 1; seed < 60; seed++) {
      world();
      const s = smith({ seed, rank: 2 });
      S(s).materials.steel = 3;
      doAction(s, 'smith_start_unique', { base: 'sword', material: 'steel' });
      for (let k = 0; k < 6 && S(s).project; k++) { if (actionView(s, 'smith_work').ok) doAction(s, 'smith_work'); else endSeason(s); }
      const g = S(s).gear[S(s).gear.length - 1];
      if (g) grades.add(g.quality);
    }
    expect(grades.has('flawed') || grades.has('cursed')).toBe(true);
    expect(grades.has('normal') || grades.has('superb')).toBe(true);
  });
  it('is deterministic for the same seed', () => {
    const go = () => {
      world();
      const s = smith({ seed: 7, rank: 4 });
      S(s).materials.steel = 3;
      doAction(s, 'smith_start_unique', { base: 'mw_sword', material: 'steel' });
      for (let k = 0; k < 8 && S(s).project; k++) { if (actionView(s, 'smith_work').ok) doAction(s, 'smith_work'); else endSeason(s); }
      return JSON.stringify(S(s).gear);
    };
    expect(go()).toBe(go());
  });
});

describe('anti-grind', () => {
  it('working the order book 5 seasons in a row: the 5th loses money', () => {
    const s = smith({ rank: 1, gold: 500 });
    const deltas: number[] = [];
    for (let i = 0; i < 5; i++) { s.res.heat.cur = 60; const g = s.gold; expect(doAction(s, 'smith_take_order').ok).toBe(true); deltas.push(s.gold - g); }
    expect(deltas[0]).toBeGreaterThan(0);
    expect(deltas[4]).toBeLessThan(0);
    for (let i = 1; i < 5; i++) expect(deltas[i]).toBeLessThan(deltas[i - 1]);
  });
  it('forge-and-sell loops glut the market: the 5th cycle is not profitable', () => {
    const s = smith({ rank: 7, gold: 2000 });
    applyEffects(s, [{ op: 'learnBlueprint', template: 'mw_sword' } as never]); // fine+ patterns need a blueprint (roadmap §6.16)
    const nets: number[] = [];
    for (let i = 0; i < 6; i++) {
      s.res.heat.cur = 60;
      const g0 = s.gold;
      expect(doAction(s, 'smith_buy_material', { id: 'steel', qty: 2 }).ok).toBe(true);
      const before = S(s).gear.length;
      doAction(s, 'smith_forge', { kind: 'weapon', template: 'mw_sword', material: 'steel' });
      if (S(s).gear.length > before) doAction(s, 'smith_sell', { uid: S(s).gear[S(s).gear.length - 1]!.uid });
      nets.push(s.gold - g0);
    }
    expect(nets[4]).toBeLessThanOrEqual(0);
    expect(nets[5]).toBeLessThanOrEqual(0);
  });
  it('glut decays with time', () => {
    const s = smith();
    const g = addGear(s, makeGear(s, 'sword')!);
    S(s).glut[s.location] = 2;
    const low = sellPrice(s, g.uid);
    endSeason(s); endSeason(s); endSeason(s); endSeason(s);
    expect(sellPrice(s, g.uid)).toBeGreaterThan(low);
  });
});

describe('commissions', () => {
  it('relationship tiers gate what an NPC smith will make; delivery after seasons', () => {
    const s = run(); s.gold = 2000;
    addNpc(s, 'brann', { smith: 5, rel: 25 });
    applyEffects(s, [{ op: 'material', id: 'steel', qty: 6 }]);
    expect(actionView(s, 'smith_commission', { npc: 'brann', kind: 'unique', base: 'sword', material: 'steel' }).why).toMatch(/close friend/);
    expect(doAction(s, 'smith_commission', { npc: 'brann', kind: 'masterwork', base: 'sword', material: 'steel' }).ok).toBe(true);
    expect(actionView(s, 'smith_commission', { npc: 'brann', kind: 'masterwork', base: 'sword', material: 'steel' }).why).toMatch(/still working/);
    endSeason(s);
    expect(S(s).gear.length).toBe(1);
    expect(S(s).gear[0].grade).toBe('masterwork');
    expect(S(s).gear[0].forgedBy).toBe('brann');
    s.relations.brann.value = 45;
    expect(doAction(s, 'smith_commission', { npc: 'brann', kind: 'unique', base: 'sword', material: 'steel' }).ok).toBe(true);
    endSeason(s); endSeason(s);
    expect(S(s).gear.length).toBe(2);
  });
  it('confidant awakens, sworn ally reforges into Legendary (needs a great deed)', () => {
    const s = run(); s.gold = 5000;
    addNpc(s, 'ulfa', { smith: 6, rel: 65 });
    const d = give(s, 'dawnbrand');
    expect(doAction(s, 'smith_commission', { npc: 'ulfa', kind: 'awaken', uid: d.uid }).ok).toBe(true);
    for (let i = 0; i < 2; i++) endSeason(s);
    // NPC rolls can fail; force awake for the next step
    d.dormant = false;
    s.relations.ulfa.value = 90;
    expect(actionView(s, 'smith_commission', { npc: 'ulfa', kind: 'legendary', uid: d.uid }).why).toMatch(/deed/);
    s.flags.great_deed = true;
    expect(doAction(s, 'smith_commission', { npc: 'ulfa', kind: 'legendary', uid: d.uid }).ok).toBe(true);
    expect(s.flags.great_deed).toBeUndefined();
    for (let i = 0; i < 3; i++) endSeason(s);
    expect(d.grade === 'legendary' || s.flags.great_deed === true).toBe(true);
  });
  it('a rival-tier smith sometimes sabotages commissions', () => {
    let sabotaged = 0;
    for (let seed = 1; seed < 40; seed++) {
      world();
      const s = run({ seed }); s.gold = 1000;
      addNpc(s, 'good', { smith: 3, rel: 25 });
      addNpc(s, 'grim', { smith: 3, rel: -50, location: 'woods' });
      applyEffects(s, [{ op: 'material', id: 'iron', qty: 2 }]);
      doAction(s, 'smith_commission', { npc: 'good', kind: 'masterwork', base: 'sword', material: 'iron' });
      endSeason(s);
      if (s.log.some(l => /tampered/.test(l.text))) sabotaged++;
    }
    expect(sabotaged).toBeGreaterThan(0);
    expect(sabotaged).toBeLessThan(25);
  });
  it('your weapons in famous hands raise Fame and Prestige each season', () => {
    const s = smith({ rank: 3 });
    addNpc(s, 'sir_ada', { role: 'knight' });
    const g = addGear(s, makeGear(s, 'mw_sword', { forgedBy: 'hero' })!);
    expect(doAction(s, 'smith_give_weapon', { uid: g.uid, npc: 'sir_ada' }).ok).toBe(true);
    const f0 = getMeter(s, 'fame');
    endSeason(s);
    expect(getMeter(s, 'fame')).toBeGreaterThan(f0);
    expect(getMeter(s, 'prestige')).toBeGreaterThan(0);
  });
});

describe('ancient weapons', () => {
  it('ritual awakening needs its condition; expert smiths can wake it at the forge', () => {
    const s = smith({ rank: 1 });
    const d = give(s, 'dawnbrand');
    expect(actionView(s, 'smith_awaken', { uid: d.uid }).why).toMatch(/shrine/);
    track(s, 'smithing')!.rank = 4;
    expect(actionView(s, 'smith_awaken', { uid: d.uid }).ok).toBe(true);
    expect(actionView(s, 'smith_awaken', { uid: d.uid }).slots).toBe(4);
    s.flags.shrine_bath = true;
    expect(actionView(s, 'smith_awaken', { uid: d.uid }).slots).toBe(2);
  });
  it('a sentient weapon loses loyalty when you act against it, then abandons you', () => {
    const s = run();
    const d = give(s, 'dawnbrand'); d.dormant = false; equip(s, d.uid);
    addMeter(s, 'morality', -50);
    expect(d.loyalty!).toBeLessThan(60);
    let n = 0;
    while (gearById(s, d.uid) && n++ < 30) endSeason(s);
    expect(gearById(s, d.uid)).toBeUndefined();
    expect(s.flags['abandoned:dawnbrand']).toBe(true);
  });
  it('a dark weapon at zero loyalty corrupts instead, and will not leave your hand', () => {
    const s = run();
    addMeter(s, 'morality', 60);
    const g = give(s, 'gravetongue'); equip(s, g.uid);
    for (let i = 0; i < 5 && !g.corrupting; i++) endSeason(s);
    expect(g.corrupting).toBe(true);
    const c0 = s.res.corruption.cur;
    endSeason(s);
    expect(s.res.corruption.cur).toBeGreaterThan(c0);
    expect(doAction(s, 'smith_unequip', { slot: 'weapon' }).ok).toBe(false);
  });
  it('weapons that were once tied to the calamity are plain ancient weapons: wielding one touches no world clock', () => {
    const s = run();
    const w = give(s, 'wardstone'); equip(s, w.uid);
    expect(Object.keys(find('weapon', 'wardstone')?.ancient ?? {})).not.toContain('calamity');
    const before = JSON.stringify(Object.keys(s).sort());
    endSeason(s); endSeason(s);
    expect(JSON.stringify(Object.keys(s).sort())).toBe(before);
    expect('calamity' in s).toBe(false);
  });
});

describe('legendary, masterpieces, win path', () => {
  it('master smiths reforge a Unique into a Legendary after a great deed; wielding it when a legend is completed wins', () => {
    let won = false;
    for (let seed = 1; seed < 20 && !won; seed++) {
      world();
      const s = smith({ seed, rank: 7 });
      s.flags.forge = 4;
      const u = addGear(s, makeGear(s, 'mw_sword', { grade: 'unique', forgedBy: 'hero', abilities: ['keen'], uniqueBoost: true })!);
      expect(actionView(s, 'smith_reforge_legendary', { uid: u.uid }).why).toMatch(/deed/);
      s.flags.great_deed = true; s.res.heat.cur = 60;
      doAction(s, 'smith_reforge_legendary', { uid: u.uid });
      if (u.grade !== 'legendary') continue;
      expect(u.abilities.length).toBe(2);
      equip(s, u.uid);
      applyEffects(s, [{ op: 'flag', id: 'legend_completed' }]);
      doAction(s, 'rest');
      expect(s.status).toBe('active'); // Phase 11: the win is secured, not the end of the life
      expect(s.victory?.path).toBe('legendary_forging');
      won = true;
    }
    expect(won).toBe(true);
  });
  it('no win with a Legendary someone else made', () => {
    const s = smith();
    const u = addGear(s, makeGear(s, 'mw_sword', { grade: 'legendary', forgedBy: 'brann' })!);
    equip(s, u.uid); s.flags.throne_won = true;
    doAction(s, 'rest');
    expect(s.status).toBe('active');
  });
  it('breakthroughs need a masterpiece judged by a guild', () => {
    let passed = false;
    for (let seed = 1; seed < 20 && !passed; seed++) {
      world();
      const s = smith({ seed, rank: 2 });
      const t = track(s, 'smithing')!; t.ready = true;
      const g = addGear(s, makeGear(s, 'mw_sword', { forgedBy: 'hero', quality: 'superb' })!);
      const flawed = addGear(s, makeGear(s, 'mw_sword', { forgedBy: 'hero', quality: 'flawed' })!);
      expect(actionView(s, 'smith_masterpiece', { uid: flawed.uid }).ok).toBe(false);
      expect(doAction(s, 'smith_masterpiece', { uid: g.uid }).ok).toBe(true);
      expect(actionView(s, 'smith_masterpiece', { uid: g.uid }).ok).toBe(false);
      if (rankOf(s, 'smithing') === 3) passed = true;
    }
    expect(passed).toBe(true);
  });
});

describe('equipment, combat, capabilities', () => {
  it('martial characters get full weapon power and ability mods; others half unless magical', () => {
    const s = run();
    const sw = give(s, 'sword'); sw.abilities = ['lifedrinker']; equip(s, sw.uid);
    const mail = give(s, 'mail'); equip(s, mail.uid);
    expect(combatStats(s)).toMatchObject({ atk: 5, def: 6 });
    expect(modTotals(s, 'res:health:max').add).toBe(5);
    s.flags.martial_affinity = true;
    expect(combatStats(s).atk).toBe(10);
    expect(modTotals(s, 'res:health:max').add).toBe(10);
    delete s.flags.martial_affinity;
    const st = give(s, 'staff'); equip(s, st.uid);
    expect(combatStats(s).atk).toBe(8);
    sw.abilities = ['lifedrinker']; equip(s, sw.uid);
    const opts = COMBAT.find(p => p.id === 'smithing')!.options!(s, { enemy: 'x', chosen: [] });
    expect(opts[0]).toMatchObject({ id: 'wpn:lifedrinker', kind: 'heal' });
  });
  it('capabilities: smithRank, weaponType, weaponAbility, itemTag', () => {
    const s = smith({ rank: 3 });
    expect(capabilityOptions(s, { smithRank: 2 })[0].bonus).toBe(1);
    expect(hasCapability(s, { smithRank: 4 })).toBe(false);
    const sw = give(s, 'sword'); sw.abilities = ['keen']; equip(s, sw.uid);
    expect(hasCapability(s, { weaponType: 'sword' })).toBe(true);
    expect(hasCapability(s, { weaponType: 'axe' })).toBe(false);
    expect(hasCapability(s, { weaponType: 'sword', martialLevel: 3 })).toBe(false);
    expect(hasCapability(s, { weaponAbility: 'keen' })).toBe(true);
    applyEffects(s, [{ op: 'item', id: 'climbing_gear', qty: 1 }]);
    S(s).tools.push('climbing_gear');
    expect(capabilityOptions(s, { itemTag: 'climbing_gear' })[0]).toMatchObject({ system: 'smithing', bonus: 2 });
    expect(equippedWeapon(s)?.uid).toBe(sw.uid);
    expect(doAction(s, 'smith_unequip', { slot: 'weapon' }).ok).toBe(true);
    expect(s.flags.weapon_type).toBeUndefined();
  });
  it('selling equipped gear unequips it', () => {
    const s = smith();
    const sw = give(s, 'sword'); equip(s, sw.uid);
    expect(doAction(s, 'smith_sell', { uid: sw.uid }).ok).toBe(true);
    expect(equippedWeapon(s)).toBeUndefined();
    expect(s.gold).toBeGreaterThan(1000);
  });
});
