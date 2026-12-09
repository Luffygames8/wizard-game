/** Phase 10 done-when: meta unlocks grant nothing until earned; mistaken marks can be revealed; rare traits stay rare. */
import { it, expect, describe } from 'vitest';
import { boot } from '../../core/boot';
import { all, find } from '../../core/db';
import { newRun } from '../../core/run';
import { newMeta } from '../../core/meta';
import { doAction } from '../../core/actions';
import { character } from '../../core/character';
import { modTotals } from '../../core/mods';
import { COMBAT } from '../../core/combat';
import { applyEffects } from '../../core/effects';
import { openTrack, tracks } from '../../core/progress';
import { ms, styleKey } from '../martial/state';
import { schoolTrack } from '../magic/lib';
import { rollBirthTraits, awakenTraits, believedOf, ps } from './index';

boot();
const life = (cls = 'wizard', seed = 41, unlocks: string[] = []) => {
  const meta = newMeta(); meta.unlocks.push(...unlocks);
  const s = newRun({ startAge: 20, mode: 'custom', seed, class: cls, race: 'human' }, meta);
  character(s).traits = [];
  return s;
};
type S = ReturnType<typeof life>;
const giveTrait = (s: S, id: string, awakened = true) => {
  const d = find('innateTrait', id)!;
  character(s).traits.push({ id, tier: d.tier, awakened, believed: d.apparent ?? d.truth });
  return character(s).traits[character(s).traits.length - 1];
};
const advOptions = (s: S) => COMBAT.find(p => p.id === 'paths')!.options!(s, { enemy: 'bandit', chosen: [] });

describe('advanced classes', () => {
  it('a meta-unlocked hidden class grants nothing until the character meets its in-life requirements', () => {
    const s = life('wizard', 41, ['adv_starborn_seer']);
    expect(s.flags['unlock:adv_starborn_seer']).toBe(true);
    const arcana = modTotals(s, 'check:arcana').add;
    expect(doAction(s, 'take_advanced_class', { cls: 'starborn_seer' }).ok).toBe(false);
    expect(advOptions(s)).toEqual([]);
    expect(modTotals(s, 'check:arcana').add).toBe(arcana);
    giveTrait(s, 'dragon_eyes');
    expect(doAction(s, 'take_advanced_class', { cls: 'starborn_seer' }).ok).toBe(true);
    expect(advOptions(s).map(o => o.id)).toContain('adv:starborn_seer');
  });

  it('without the past-life unlock the hidden class stays closed, even when qualified', () => {
    const s = life();
    giveTrait(s, 'dragon_eyes');
    expect(doAction(s, 'take_advanced_class', { cls: 'starborn_seer' }).ok).toBe(false);
  });

  it('a hybrid has its own mechanic, not a stack of its parents', () => {
    const s = life('swordsman');
    applyEffects(s, [{ op: 'learnSchool', school: 'fire' }]);
    schoolTrack(s, 'fire')!.rank = 2;
    const style = ms(s).styles[0] ?? 'flowing_river';
    if (!ms(s).styles.includes(style)) ms(s).styles.push(style);
    (tracks(s)[styleKey(style)] ?? openTrack(s, styleKey(style), 'martial')).rank = 2;
    expect(doAction(s, 'take_advanced_class', { cls: 'spellblade' }).ok).toBe(true);
    const o = advOptions(s).find(x => x.id === 'adv:spellblade')!;
    expect(o.tags).toContain('mech:pierce');
    // neither parent carries that mechanic
    expect(COMBAT.filter(p => p.id !== 'paths' && p.id !== 'lore').flatMap(p => p.options?.(s, { enemy: 'bandit', chosen: [] }) ?? []).some(x => x.tags?.includes('mech:pierce'))).toBe(false);
  });
});

describe('marks, paths and heredity', () => {
  it('a character believed to be profane can later be shown to be something else', () => {
    const s = life('wizard', 43);
    const t = giveTrait(s, 'twilight_mark');
    expect(believedOf(t)).toBe('profane');
    s.location = 'lumenhal';
    expect(doAction(s, 'path_seek_mentor', { path: 'twilight_witness' }).ok).toBe(true);
    s.hero.attrs.intellect = 30; s.hero.attrs.willpower = 30;
    for (let i = 0; i < 12 && believedOf(t) === 'profane'; i++) { s.pending = undefined; s.clock.slot = 0; doAction(s, 'path_trial', { path: 'twilight_witness' }); }
    expect(believedOf(t)).toBe('divine');
    expect(t.revealed).toBe(true);
  });

  it('completing a path transforms the character', () => {
    const s = life('wizard', 44);
    giveTrait(s, 'dawn_brand');
    s.location = 'aetherfall';
    expect(doAction(s, 'path_seek_mentor', { path: 'dawnsworn' }).ok).toBe(true);
    s.hero.attrs.willpower = 40; s.hero.attrs.charisma = 40; s.hero.attrs.intellect = 40;
    const def0 = modTotals(s, 'combat:def').add;
    for (let i = 0; i < 30 && !ps(s).paths.dawnsworn.done; i++) {
      s.pending = undefined; s.clock.slot = 0;
      const tr = find('path', 'dawnsworn')!.trials[ps(s).paths.dawnsworn.stage];
      s.location = tr.where ?? 'aetherfall';
      doAction(s, 'path_trial', { path: 'dawnsworn' });
    }
    expect(ps(s).paths.dawnsworn.done).toBe(true);
    expect(modTotals(s, 'combat:def').add).toBeGreaterThan(def0);
  });

  it('rare traits are rare at birth', () => {
    const n = 3000; let high = 0, divine = 0, any = 0;
    const s = life();
    for (let i = 0; i < n; i++) {
      character(s).traits = []; s.rng = (i * 2654435761) | 0;
      rollBirthTraits(s);
      if (character(s).traits.length) any++;
      if (character(s).traits.some(t => t.tier >= 5)) high++;
      if (character(s).traits.some(t => t.tier === 6)) divine++;
    }
    expect(any / n).toBeGreaterThan(0.3);
    expect(high / n).toBeLessThan(0.02);
    expect(divine / n).toBeLessThan(0.01);
  });

  it('awakening cannot be farmed: repeating within a year, or burning rolls, changes nothing', () => {
    const outcomes = new Set<boolean>();
    for (let k = 0; k < 6; k++) {
      const s = life('wizard', 47);
      const t = giveTrait(s, 'storm_eyes', false);
      s.clock.turn = 4 * 5 + 3; s.res.health.cur = 1; // stress, end of a year
      for (let i = 0; i < k; i++) s.rng = (s.rng * 31 + 7) | 0; // shift the run's own rolls
      for (let i = 0; i < 20; i++) awakenTraits(s);
      outcomes.add(t.awakened);
    }
    expect(outcomes.size).toBe(1);
  });

  it('apprentices sometimes carry their mentor’s marks', () => {
    const s = life();
    giveTrait(s, 'odd_eyes'); giveTrait(s, 'storm_eyes');
    const npcs = Object.values(s.npcs).slice(0, 40);
    for (const n of npcs) { n.mentor = 'hero'; n.alive = true; n.traitsRolled = false; }
    doAction(s, 'rest');
    const carriers = npcs.filter(n => n.traits?.length).length;
    expect(carriers).toBeGreaterThan(0);
    expect(carriers).toBeLessThan(npcs.length);
    void all;
  });
});
