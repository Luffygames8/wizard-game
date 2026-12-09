import { it, expect, describe } from 'vitest';
import { boot } from '../../core/boot';
import { newRun } from '../../core/run';
import { doAction } from '../../core/actions';
import { applyEffects, newCtx } from '../../core/effects';
import { endSeason } from '../../core/clock';
import { all } from '../../core/db';
import { deserialize } from '../../core/save';
import { st, makeBeast, shareExperience, addBondXp, BOND_XP } from './model';
import { bondPath, needsMet, experienceMult, ritualOpen } from './bonding';
import type { RunState } from '../../core/state';

boot();
const keeper = (seed = 1, race = 'human') => {
  const s = newRun({ mode: 'custom', seed, startAge: 16, class: 'beast_tamer', race });
  s.location = 'aldermere';
  return s;
};
const give = (s: RunState, id: string) => { applyEffects(s, [{ op: 'beast', id } as never], newCtx()); return st(s).party[st(s).party.length - 1]; };
const calm = (s: RunState) => { s.pending = undefined; s.calamity.doom = 0; for (const k of ['health', 'stamina', 'sanity']) if (s.res[k]) s.res[k].cur = s.res[k].max; };
/** Fill generic bond XP for a few seasons (events): this alone stops at bond 2. */
const generic = (s: RunState) => { for (let i = 0; i < 4; i++) { for (const b of st(s).party) addBondXp(s, b, 40, 'event'); calm(s); endSeason(s); } };

describe('bonding from shared experience', () => {
  it('no beast in the game has a food cost, and none needs feeding', () => {
    for (const b of all('beast')) expect((b as Record<string, unknown>).food).toBeUndefined();
    const s = keeper(2);
    give(s, 'ash_hound'); give(s, 'meadow_hawk');
    const n = st(s).party.length;
    s.gold = 0;
    for (let i = 0; i < 12; i++) { calm(s); endSeason(s); }
    expect(st(s).party.length).toBe(n);
  });

  it('two species reach bond 3 through different required experiences', () => {
    const s = keeper(3);
    const hound = give(s, 'ash_hound'), hawk = give(s, 'meadow_hawk');
    expect(bondPath(all('beast').find(b => b.id === 'ash_hound')).needs).toEqual({ combat: 2 });
    expect(bondPath(all('beast').find(b => b.id === 'meadow_hawk')).needs).toEqual({ habitat: 2 });
    generic(s);
    expect(hound.bond).toBe(2); expect(hawk.bond).toBe(2); // generic bond points alone stop at 2
    expect(hound.bondXp).toBe(BOND_XP[2]);
    // the hound does not care for wandering its home hills; it wants to fight beside you
    for (let i = 0; i < 2; i++) { calm(s); doAction(s, 'explore'); calm(s); endSeason(s); }
    expect(hawk.bond).toBe(3);          // exploring the heartlands is the hawk's experience
    expect(hound.bond).toBe(2);
    shareExperience(s, hound, 'combat'); shareExperience(s, hound, 'combat');
    expect(hound.bond).toBe(3);
    expect(hound.exp!.combat).toBe(2);
    expect(hawk.exp!.combat ?? 0).toBe(0);
  });

  it('two beasts of one species from different habitats have different affinities', () => {
    const s = keeper(4);
    const a = makeBeast(s, 'river_otter', { origin: 'tidelands' });
    const b = makeBeast(s, 'river_otter', { origin: 'ironpeaks' });
    expect(a.affinities!.water).toBeGreaterThan(0);
    expect(b.affinities!.earth).toBeGreaterThan(0);
    expect(a.affinities!.earth ?? 0).toBe(0);
    expect(Object.keys(a.affinities!).sort()).not.toEqual(Object.keys(b.affinities!).sort());
  });

  it('rites belong to a season and place; elemental experiences need the element', () => {
    const s = keeper(5);
    const moth = give(s, 'moon_moth');
    const r = [0, 1, 2, 3].map(() => { const ok = ritualOpen(s, moth, ['spring', 'summer', 'autumn', 'winter'][(s.clock.turn) % 4]); calm(s); endSeason(s); return ok; });
    expect(r.filter(x => x === true).length).toBeLessThanOrEqual(1);
    const sal = give(s, 'ember_salamander');
    expect(doAction(s, 'beast_attune', { beast: sal.uid }).ok).toBe(false); // no fire in the heartlands, no fire magic
    s.location = 'hammerdeep'; calm(s);
    expect(doAction(s, 'beast_attune', { beast: sal.uid }).ok).toBe(true);
    expect(sal.exp!.element).toBe(1);
  });

  it('some peoples bond faster with beasts of certain elements', () => {
    const human = keeper(6, 'human'), elf = keeper(6, 'elf');
    const h = give(human, 'meadow_hawk'), e = give(elf, 'meadow_hawk');
    e.personality = h.personality;
    expect(experienceMult(elf, e, 'habitat')).toBeGreaterThan(experienceMult(human, h, 'habitat'));
  });

  it('rare variants appear and are stronger', () => {
    const s = keeper(7);
    const many = Array.from({ length: 400 }, () => makeBeast(s, 'ash_hound'));
    const variants = many.filter(b => b.variant);
    expect(variants.length).toBeGreaterThan(0);
    expect(variants.length).toBeLessThan(40);
    const plain = many.find(b => !b.variant && !b.traits.length)!;
    expect(variants[0].stats.hp).toBeGreaterThan(plain.stats.hp);
  });

  it('bond 4 unlocks communication', () => {
    const s = keeper(8);
    const hound = give(s, 'ash_hound');
    expect(doAction(s, 'beast_commune', { beast: hound.uid }).ok).toBe(false);
    hound.exp = { combat: 10 };
    for (let i = 0; i < 6; i++) { addBondXp(s, hound, 40, 'event'); calm(s); endSeason(s); }
    expect(hound.bond).toBeGreaterThanOrEqual(4);
    expect(doAction(s, 'beast_commune', { beast: hound.uid }).ok).toBe(true);
  });

  it('old saves: hunger is dropped and bonded beasts keep their level', () => {
    const s = keeper(9);
    const hound = give(s, 'ash_hound');
    hound.bond = 4;
    const raw = JSON.parse(JSON.stringify(s));
    raw.version = 5;
    const inst = raw.sys.beasts.party.find((x: { uid: string }) => x.uid === hound.uid); inst.hunger = 2; delete inst.exp; raw.sys.beasts.fedTurn = 3;
    const t = deserialize(JSON.stringify({ format: 'arcane-life', version: 5, savedAt: 0, summary: {}, run: raw }));
    const b = st(t).party.find(x => x.uid === hound.uid)!;
    expect((b as unknown as Record<string, unknown>).hunger).toBeUndefined();
    expect(b.bond).toBe(4);
    expect(needsMet(b, 4)).toBe(true);
  });
});
