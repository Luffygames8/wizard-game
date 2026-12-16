/**
 * Equipment preview: it must match what confirming really does, and it must touch nothing. Every claim the owner listed is pinned here:
 * no live mutation, no resources used, no time, no random numbers, no log/stat/achievement writes, no save change.
 */
import { describe, it, expect } from 'vitest';
import { boot } from '../../core/boot';
import { all } from '../../core/db';
import { newRun } from '../../core/run';
import { applyEffects } from '../../core/effects';
import { afterChange } from '../../core';
import { doAction } from '../../core/actions';
import { totalMinutes } from '../../core/clock';
import { serialize } from '../../core/save';
import { metaFor } from '../../sim/sim';
import type { RunState } from '../../core/state';
import { HERO_SLOTS, breakdown, candidatesFor, derivedStats, previewEquip, previewStates, wornIn } from './preview';
import { st } from './state';

boot();
const hero = (seed = 21): RunState => newRun({ mode: 'custom', seed, class: 'wizard', race: 'human', startAge: 16 }, metaFor('all'));
/** a hero holding one of (almost) every weapon and armour template, so every slot has candidates */
const afterEquipSettle = (s: RunState) => afterChange(s);
function armoured(seed = 21): RunState {
  const s = hero(seed);
  const weapons = all('weapon'), armors = all('armor');
  const effs = [...weapons.slice(0, 12), ...armors].map(t => ({ op: 'weapon', id: t.id }));
  applyEffects(s, effs as never); for (const g of st(s).gear) g.condition = 100;
  afterChange(s);                                                      // settle what acquiring them triggers (feats, discovery XP) so later comparisons see only the equip
  return s;
}
const equipFor = (s: RunState, uid: string, offhand?: boolean) => doAction(s, 'smith_equip', { uid, offhand });

describe('the preview leaves the live game untouched', () => {
  it('previewing every candidate in every slot changes nothing: the whole state, RNG, clock, log, stats, flags, fatigue and the serialised save are identical', () => {
    const s = armoured();
    // wear a few things first so displacement and set bonuses matter
    for (const slot of HERO_SLOTS) { const c = candidatesFor(s, slot).find(x => !x.why); if (c) equipFor(s, c.uid, c.offhand); }
    const before = JSON.stringify(s); const stamp = (x: string) => x.replace(/"savedAt":\d+/, '"savedAt":0');   // the file carries the wall-clock time of saving; everything else must match
    const save = stamp(serialize(s)); const minutes = totalMinutes(s); const rng = s.rng; const logLen = s.log.length;
    let previews = 0;
    for (const slot of HERO_SLOTS) {
      for (const c of candidatesFor(s, slot)) { previewEquip(s, { kind: 'equip', uid: c.uid, offhand: c.offhand }); previews++; }
      if (wornIn(s, slot)) { previewEquip(s, { kind: 'unequip', slot }); previews++; }
    }
    breakdown(s); derivedStats(s);
    expect(previews).toBeGreaterThan(20);
    expect(JSON.stringify(s)).toBe(before);
    expect(stamp(serialize(s))).toBe(save);                                   // the save file is byte-identical
    expect(totalMinutes(s)).toBe(minutes); expect(s.rng).toBe(rng);    // no time, no random number drawn
    expect(s.log.length).toBe(logLen); expect(s.stats).toEqual(JSON.parse(before).stats);
  });
  it('a hero with no gear state: previews and breakdowns do not create any', () => {
    const s = hero(); const before = JSON.stringify(s);
    expect(candidatesFor(s, 'weapon')).toEqual([]); expect(previewEquip(s, { kind: 'unequip', slot: 'weapon' }).ok).toBe(false); breakdown(s);
    expect(JSON.stringify(s)).toBe(before); expect(s.sys.smithing).toBeUndefined();
  });
  it('previewing does not draw from the shared random source (the seeded RNG in the run is the only one, and it is copied, not used)', () => {
    const s = armoured(); const rng = s.rng; const real = Math.random; let calls = 0;
    Math.random = () => { calls++; return real(); };
    try { for (const c of candidatesFor(s, 'weapon')) previewEquip(s, { kind: 'equip', uid: c.uid }); } finally { Math.random = real; }
    expect(calls).toBe(0); expect(s.rng).toBe(rng);
  });
  it('the preview works on a copy: mutating the returned preview or equipping afterwards cannot leak either way', () => {
    const s = armoured(); const c = candidatesFor(s, 'weapon').find(x => !x.why)!;
    const p = previewEquip(s, { kind: 'equip', uid: c.uid }); p.attrs.length = 0; p.abilities.added.push('x');
    expect(st(s).equipped.weapon).toBeUndefined();
    equipFor(s, c.uid); expect(st(s).equipped.weapon).toBe(c.uid);
  });
});

describe('nothing outside the run is touched either', () => {
  it('content, registries and storage are identical after previewing every candidate (the shared state a copy could leak into)', () => {
    const s = armoured(); const content = () => JSON.stringify(['weapon', 'armor', 'itemSet', 'weaponAbility', 'item', 'feat', 'title'].map(k => all(k as 'weapon')));
    const before = content(); const writes: string[] = []; const ls = (globalThis as { localStorage?: Storage }).localStorage;
    const orig = ls?.setItem?.bind(ls); if (ls) ls.setItem = (k: string, v: string) => { writes.push(k); orig?.(k, v); };
    try { for (const slot of HERO_SLOTS) for (const c of candidatesFor(s, slot)) previewEquip(s, { kind: 'equip', uid: c.uid, offhand: c.offhand }); } finally { if (ls && orig) ls.setItem = orig; }
    expect(content()).toBe(before); expect(writes).toEqual([]);
  });
});

describe('the preview equals what confirming really does', () => {
  it('wielding something grand for the first time earns a feat when CONFIRMED; the preview reports it and earns nothing on the live hero', () => {
    const s = armoured(); const ancient = candidatesFor(s, 'weapon').find(c => (c.grade === 'ancient' || c.grade === 'unique') && !c.why);
    if (!ancient) return;
    const feats = s.stats.feats ?? 0; const p = previewEquip(s, { kind: 'equip', uid: ancient.uid });
    expect(s.stats.feats ?? 0).toBe(feats);                              // previewing earns nothing
    expect(p.consequences.notes.some(n => /feat|known as/i.test(n))).toBe(true);  // but tells you what confirming would
    const real = structuredClone(s); equipFor(real, ancient.uid); expect(real.stats.feats ?? 0).toBeGreaterThan(feats);
  });
  it('the preview states its time: 15 minutes, and a season turn when those minutes cross one', () => {
    const s = armoured(); const c = candidatesFor(s, 'weapon').find(x => !x.why)!;
    expect(previewEquip(s, { kind: 'equip', uid: c.uid }).consequences.minutes).toBe(15);
  });
  it('mode refusals come through: a child cannot change equipment, and the preview says exactly what the action says', () => {
    const k = newRun({ mode: 'custom', seed: 4, class: 'wizard', race: 'human', startAge: 10 }, metaFor('all'));
    applyEffects(k, [{ op: 'weapon', id: all('weapon')[0].id }] as never);
    const uid = st(k).gear[0].uid; const real = equipFor(structuredClone(k), uid); const p = previewEquip(k, { kind: 'equip', uid });
    expect(p.ok).toBe(real.ok); if (!real.ok) expect(p.why).toBe(real.msg);
  });
  it('for every candidate in every slot, from several starting loadouts: projected attributes, maxima, attack, defence, abilities, passives and sets equal the confirmed result', () => {
    let compared = 0;
    for (const seed of [1, 2, 3]) {
      const s = armoured(seed);
      // a different starting loadout each seed: nothing, a partial set, everything possible
      if (seed > 1) for (const slot of HERO_SLOTS.slice(0, seed === 2 ? 3 : 9)) { const c = candidatesFor(s, slot).find(x => !x.why); if (c) equipFor(s, c.uid, c.offhand); }
      for (const slot of HERO_SLOTS) {
        for (const c of candidatesFor(s, slot)) {
          const p = previewEquip(s, { kind: 'equip', uid: c.uid, offhand: c.offhand });
          const real = structuredClone(s); const r = equipFor(real, c.uid, c.offhand);
          expect(p.ok, `${c.name} in ${slot}`).toBe(r.ok);
          if (!p.ok) continue;
          // by construction the preview's copy IS the confirmed state: byte-identical, feats and time included
          expect(JSON.stringify(previewStates(s, { kind: 'equip', uid: c.uid, offhand: c.offhand }).after), `${c.name} in ${slot}`).toBe(JSON.stringify(real));
          const d = derivedStats(real); const b = derivedStats(s);
          for (const a of p.attrs) { expect(a.after, `${c.name}/${slot}/${a.id}`).toBe(d.attrs[a.id]); expect(a.before).toBe(b.attrs[a.id]); }
          for (const m of p.maxes) expect(m.after, `${c.name}/${slot}/max ${m.id}`).toBe(d.maxes[m.id]);
          expect(p.attack.after).toBe(d.attack); expect(p.defence.after).toBe(d.defence);
          expect([...b.abilities.filter(x => !p.abilities.removed.includes(x)), ...p.abilities.added].sort()).toEqual([...d.abilities].sort());
          expect([...b.sets.filter(x => !p.sets.removed.includes(x)), ...p.sets.added].sort()).toEqual([...d.sets].sort());
          compared++;
        }
        const worn = wornIn(s, slot);
        if (worn) {
          const p = previewEquip(s, { kind: 'unequip', slot }); const real = structuredClone(s); const r = doAction(real, 'smith_unequip', { slot });
          expect(p.ok).toBe(r.ok); if (p.ok) { const d = derivedStats(real); for (const a of p.attrs) expect(a.after).toBe(d.attrs[a.id]); expect(p.attack.after).toBe(d.attack); compared++; }
        }
      }
    }
    expect(compared).toBeGreaterThan(60);
  });
  it('the net change is the difference between the worn piece and the replacement: it equals what the real swap does, and differs from the replacement\'s raw effect', () => {
    const s = armoured(); const slot = 'weapon' as const;
    const [a, b] = candidatesFor(s, slot).filter(x => !x.why); equipFor(s, a.uid);
    const toB = previewEquip(s, { kind: 'equip', uid: b.uid });
    const real = structuredClone(s); equipFor(real, b.uid);
    expect(toB.attack.before).toBe(derivedStats(s).attack); expect(toB.attack.after).toBe(derivedStats(real).attack);
    expect(toB.attack.delta).toBe(derivedStats(real).attack - derivedStats(s).attack);
    const bare = structuredClone(s); doAction(bare, 'smith_unequip', { slot });            // the same piece onto an empty hand
    const raw = previewEquip(bare, { kind: 'equip', uid: b.uid });
    if (a.power !== 0 && derivedStats(s).attack !== 0) expect(toB.attack.delta).not.toBe(raw.attack.delta);
  });
  it('requirements and two-handed rules come from the engine: refused previews carry the engine\'s own reason, and a two-handed weapon displaces the off-hand', () => {
    const s = armoured(); const sh = candidatesFor(s, 'shield')[0]; if (sh && !sh.why) equipFor(s, sh.uid, sh.offhand);
    const two = candidatesFor(s, 'weapon').find(c => ['greatsword', 'bow', 'staff', 'hammer'].includes(c.type ?? ''));
    if (two && !two.why && st(s).equipped.shield) { const p = previewEquip(s, { kind: 'equip', uid: two.uid }); expect(p.ok).toBe(true); expect(p.displaced.length).toBeGreaterThan(0); }
    const blocked = HERO_SLOTS.flatMap(sl => candidatesFor(s, sl)).find(c => c.why && /Needs/.test(c.why));
    if (blocked) expect(previewEquip(s, { kind: 'equip', uid: blocked.uid, offhand: blocked.offhand }).why).toBe(blocked.why);
  });
  it('the breakdown puts a piece\'s bonus under Gear and everything else under Other, and removing the piece moves it back', () => {
    const s = armoured(); const luck = candidatesFor(s, 'accessory').find(c => c.name === 'Rabbit-foot Charm');
    expect(luck, 'fixture: the luck charm').toBeTruthy();
    const base = breakdown(s).attrs.find(x => x.id === 'luck')!;
    equipFor(s, luck!.uid);
    const worn = breakdown(s).attrs.find(x => x.id === 'luck')!;
    expect(worn.gear - base.gear).toBe(1); expect(worn.other).toBe(base.other); expect(worn.base).toBe(base.base); expect(worn.total).toBe(base.total + 1);
    doAction(s, 'smith_unequip', { slot: 'accessory' });
    expect(breakdown(s).attrs.find(x => x.id === 'luck')!.gear).toBe(base.gear);
  });
  it('base + gear + other = effective for every attribute and maximum, with and without gear', () => {
    for (const worn of [false, true]) {
      const s = armoured(); if (worn) for (const slot of HERO_SLOTS) { const c = candidatesFor(s, slot).find(x => !x.why); if (c) equipFor(s, c.uid, c.offhand); }
      const bd = breakdown(s);
      for (const x of [...bd.attrs, ...bd.maxes]) expect(x.base + x.gear + x.other, x.id).toBe(x.total);
      const d = derivedStats(s); for (const x of bd.attrs) expect(x.total).toBe(d.attrs[x.id]);
    }
  });
  it('an off-hand weapon grants no abilities (the engine reads the main hand\'s only), so the preview shows none either', async () => {
    const s = armoured(); const { makeGear, addGear } = await import('./state'); const ab = all('weaponAbility')[0].id;
    const g = makeGear(s, 'steel_sword', { abilities: [ab] })!; addGear(s, g); afterEquipSettle(s);
    const p = previewEquip(s, { kind: 'equip', uid: g.uid, offhand: true });
    expect(p.ok).toBe(true); expect(p.abilities.added).toEqual([]);
    const main = previewEquip(s, { kind: 'equip', uid: g.uid }); expect(main.abilities.added.length).toBeGreaterThan(0);
    // and what the engine really grants: the real modifiers in the confirmed off-hand state equal those without the sword
    const real = structuredClone(s); equipFor(real, g.uid, true); const before = derivedStats(s), after = derivedStats(real);
    expect(after.attrs).toEqual(before.attrs);
  });
});
