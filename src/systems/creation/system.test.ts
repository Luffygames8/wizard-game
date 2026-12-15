import { it, expect, beforeEach } from 'vitest';
import { applyEffects, newCtx, modded, registerModProvider, track, rankOf, gainXp, spendTime, doAction, REG, rankCap, openTrack, tracks, xpToNext, breakthrough, validateContent, registerContent } from '../../core';
import { world, run } from './testkit';
import { beastSlotCap, BEAST_SLOT_HARD_CAP, creationState, progressView, crossTrainView, crossTrainCap, classResource, SYSTEM_TRACK } from './index';

beforeEach(world);

// ------------------------------------------------------------------ beast slots (§2.5)
it('beast slot base comes from class + race + lineage; Beast Star talent adds one via slotsMod', () => {
  expect(beastSlotCap(run({ class: 'wizard' }))).toBe(1);
  expect(beastSlotCap(run({ class: 'wizard', race: 'beastfolk' }))).toBe(2);
  const s = run({ class: 'wizard', race: 'beastfolk', gift: 'beast_star' });
  expect(beastSlotCap(s)).toBe(3);
  expect(modded(s, 'beastSlots', s.hero.beastSlots)).toBe(3); // the formula F reads
  expect(creationState(s).slotMod).toBe(1);
  expect(creationState(s).beastSlotCap).toBe(3);
  expect(creationState(s).slotLog[0]).toMatchObject({ amount: 1, source: 'creation' });
});

it('the hard cap of 6 holds for everyone, including other systems\' beastSlots modifiers', () => {
  const s = run({ class: 'beast_tamer', race: 'beastfolk', gift: 'beast_star' });
  expect(s.hero.beastSlots).toBe(6);
  expect(beastSlotCap(s)).toBe(BEAST_SLOT_HARD_CAP);
  applyEffects(s, [{ op: 'slotsMod', amount: 3 }], newCtx());
  expect(beastSlotCap(s)).toBe(6);
  // a keystone beast / lodge provider from another system
  const w = run({ class: 'wizard' });
  registerModProvider('test:keystones', () => [{ target: 'beastSlots', add: 7 }]);
  expect(modded(w, 'beastSlots', w.hero.beastSlots)).toBe(6);
  expect(beastSlotCap(w)).toBe(6);
});

it('slotsMod can lower the cap (losing a keystone) but never below 0; args are validated', () => {
  const s = run({ class: 'wizard' });
  const ctx = newCtx();
  applyEffects(s, [{ op: 'slotsMod', amount: 2 }], ctx);
  expect(beastSlotCap(s)).toBe(3);
  expect(ctx.notes).toContain('Beast slots +2');
  applyEffects(s, [{ op: 'slotsMod', amount: -5 }], ctx);
  expect(beastSlotCap(s)).toBe(0);
  expect(modded(s, 'beastSlots', s.hero.beastSlots)).toBe(0);
  const schema = REG.effects.get('slotsMod')!.schema!;
  expect(schema.safeParse({ op: 'slotsMod', amount: 1 }).success).toBe(true);
  expect(schema.safeParse({ op: 'slotsMod', amount: 1.5 }).success).toBe(false);
  expect(schema.safeParse({ op: 'slotsMod' }).success).toBe(false);
  expect(schema.safeParse({ op: 'slotsMod', amount: 1, extra: 1 }).success).toBe(false);
});

it('the cached cap refreshes after actions and seasons', () => {
  const s = run({ class: 'wizard' });
  registerModProvider('test:lodge', st => (st.flags.lodge ? [{ target: 'beastSlots', add: 1 }] : []));
  s.flags.lodge = true;
  doAction(s, 'rest');
  expect(creationState(s).beastSlotCap).toBe(2);
  s.flags.lodge = false;
  spendTime(s, 4);
  expect(creationState(s).beastSlotCap).toBe(1);
});

// ------------------------------------------------------------------ run start: primary tracks, class identity
it('run start opens the primary track at rank 1 for each non-magic class', () => {
  const cases: [string, string, string][] = [['swordsman', 'martial', 'Trainee I'], ['alchemist', 'alchemy', 'Novice'], ['blacksmith', 'smithing', 'Novice'], ['beast_tamer', 'tamer', 'Herder']];
  for (const [cls, key, name] of cases) {
    const s = run({ class: cls });
    expect(rankOf(s, key), cls).toBe(1);
    expect(progressView(s).find(v => v.key === key)).toMatchObject({ rankName: name, role: 'primary', ready: false });
  }
  const w = run({ class: 'wizard' });
  expect(Object.keys(tracks(w))).toEqual([]); // schools are opened by magic's learnSchool
  expect(Object.values(SYSTEM_TRACK)).toEqual(['martial', 'alchemy', 'smithing', 'tamer']);
});

it('run start does not reset a track another system already opened', () => {
  const s = run({ class: 'swordsman' });
  const t = track(s, 'martial')!;
  t.xp = 40;
  REG.runStart.find(h => h.id === 'creation:start')!.fn(s);
  expect(track(s, 'martial')!.xp).toBe(40);
});

it('each class starts with a different kit, resource and main power', () => {
  const kits: Record<string, string[]> = {};
  for (const cls of ['wizard', 'alchemist', 'beast_tamer', 'swordsman', 'blacksmith']) {
    const s = run({ class: cls });
    const res = classResource(cls)!;
    expect(s.res[res]?.max, cls).toBeGreaterThan(0);
    kits[cls] = Object.keys(s.flags).filter(f => f.startsWith('stub:') || ['owns_forge', 'beast_sense', 'toxicity_tolerance'].includes(f)).sort();
  }
  expect(kits.wizard.some(f => f.startsWith('stub:learnSchool:'))).toBe(true);
  expect(kits.alchemist.filter(f => f.startsWith('stub:learnRecipe:'))).toHaveLength(4);
  expect(kits.beast_tamer.some(f => f.startsWith('stub:beast:'))).toBe(true);
  expect(kits.beast_tamer).toContain('beast_sense');
  expect(kits.swordsman.some(f => f.startsWith('stub:learnStyle:'))).toBe(true);
  expect(kits.blacksmith).toContain('owns_forge');
  expect(new Set(Object.values(kits).map(k => k.join(','))).size).toBe(5);
  expect(new Set(['wizard', 'alchemist', 'beast_tamer', 'swordsman', 'blacksmith'].map(classResource)).size).toBe(5);
});

it('class start effects are deterministic per seed', () => {
  const pickOf = (seed: number) => Object.keys(run({ class: 'wizard', seed }).flags).filter(f => f.startsWith('stub:')).sort().join();
  expect(pickOf(7)).toBe(pickOf(7));
  const seen = new Set([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(pickOf));
  expect(seen.size).toBeGreaterThan(1);
});

// ------------------------------------------------------------------ cross-training (§2.2)
it('cross-training is a cost, not a ceiling: a Wizard can master Martial, more slowly than a Swordsman', () => {
  const w = run({ class: 'wizard' });
  openTrack(w, 'martial', 'martial');
  const top = rankCap(w, track(w, 'martial')!);
  expect(top).toBe(10);
  const sw = run({ class: 'swordsman' });
  track(w, 'martial')!.rank = track(sw, 'martial')!.rank;
  expect(xpToNext(w, track(w, 'martial')!)).toBeGreaterThan(xpToNext(sw, track(sw, 'martial')!));
  track(w, 'martial')!.rank = 0;
  for (let i = 0; i < 200 && rankOf(w, 'martial') < 4; i++) {
    gainXp(w, 'martial', 500, 'combat'); spendTime(w, 4);
    if (track(w, 'martial')!.ready && track(w, 'martial')!.gate === 'trial') breakthrough(w, 'martial', true);
  }
  expect(rankOf(w, 'martial')).toBeGreaterThanOrEqual(4); // past the old cap of 3
  openTrack(sw, 'style:gale_step', 'style', { rank: 1 });
  expect(progressView(sw).find(v => v.key === 'style:gale_step')!.role).toBe('secondary');
});

it('magic cross-training limits are published for the magic system (one Tier 1 school)', () => {
  expect(creationState(run({ class: 'swordsman' })).crossLimits.magic).toEqual({ maxSchools: 1, maxTier: 1 });
  expect(creationState(run({ class: 'wizard' })).crossLimits.magic).toBeNull();
});

it('crossTrain still raises the cross-training allowance (now: where the extra cost begins) on present and future tracks', () => {
  const s = run({ class: 'swordsman' });
  openTrack(s, 'school:fire', 'magic', { rank: 1 });
  const ctx = newCtx();
  applyEffects(s, [{ op: 'crossTrain', system: 'magic' }], ctx);
  expect(creationState(s).crossLimits.magic).toEqual({ maxSchools: 2, maxTier: 2 });
  openTrack(s, 'school:water', 'magic', { rank: 1 });
  doAction(s, 'rest'); // post-action sync
  expect(track(s, 'school:water')!.capBonus).toBe(1);
  expect(track(s, 'school:fire')!.capBonus).toBe(1); // not double-applied
  const schema = REG.effects.get('crossTrain')!.schema!;
  expect(schema.safeParse({ op: 'crossTrain', system: 'magic', amount: 0 }).success).toBe(false);
});

// ------------------------------------------------------------------ anti-grind
it('XP sources respect their per-season caps with the real power systems', () => {
  const s = run({ class: 'swordsman', race: 'dwarf' }); // dwarf: no XP modifier
  let total = 0;
  for (let i = 0; i < 10; i++) total += gainXp(s, 'martial', 10, 'drill').gained;
  expect(total).toBe(20); // drill season cap
  spendTime(s, 4);
  expect(gainXp(s, 'martial', 10, 'drill').gained).toBe(10);
  // diminishing returns scale is honored
  expect(gainXp(s, 'martial', 20, 'combat', 0.5).gained).toBe(10);
});

it('progress view lists primary first with xp to next rank and cap names', () => {
  const s = run({ class: 'alchemist' });
  openTrack(s, 'martial', 'martial', { rank: 1 });
  const v = progressView(s);
  expect(v[0]).toMatchObject({ key: 'alchemy', role: 'primary', need: 160, top: 7, capName: 'Grand Alchemist' }); // Phase 4: alchemy xpBase 640 → 160
  expect(v[1]).toMatchObject({ key: 'martial', role: 'cross', cap: 10 }); // no ceiling outside the profession
});
