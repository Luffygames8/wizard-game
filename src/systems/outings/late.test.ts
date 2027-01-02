import { beforeAll, describe, expect, it } from 'vitest';
import { advanceMinutes, all, newCtx, newRun, type RunState } from '../../core';
import { boot } from '../../core/boot';
import { deserialize, serialize } from '../../core/save';
import { metaFor } from '../../sim/sim';
import { newOpeningRun } from '../awakening/opening';
import { LATE } from '../../data/outings/late.table';
import { opportunities } from './list';
import { apply, asks } from './rules';
import { bringerOf, lateDue, lateGap } from './late';

beforeAll(() => { expect(boot()).toEqual([]); });
/** someone who has done something of everything */
const full = (age: number) => {
  const s = newOpeningRun({ seed: 5 }, metaFor('all')); s.location = 'millbrook'; s.status = 'active'; s.hero.ageSeasons = age * 4;
  s.sys.outings = { v: 1, round: { n: 5 }, basket: { n: 8 }, grown: { work: { n: 8 }, ch: {} } } as never;
  Object.assign(s.flags, { 'outing:work:bridge': 'stone', 'outing:work:school': 'room', 'outing:sit:bridge': 'toll', 'outing:heard:new_wren': 'old', 'outing:heard:chair': true, 'outing:heard:trust_wren': 'lore', 'town:own': true });
  return s;
};
const season = (s: RunState) => { const t = s.clock.turn; while (s.clock.turn === t) advanceMinutes(s, 24 * 60); s.location = 'millbrook'; s.status = 'active'; s.pending = undefined as never; };
const answer = (s: RunState, i: number) => { const m = lateDue(s)!; apply(s, `late.${m.id}.${m.ways[i].id}`, newCtx({ source: 'test' })); };

describe('the weighty matters of a long life', () => {
  it('has a scene, two ways and a bringer for each, and every way settles it once', () => {
    for (const m of LATE) {
      expect(all('event').some(e => e.id === `ou_late_${m.id}`), m.id).toBe(true);
      for (const i of [0, 1]) {
        const s = full(60); s.flags['outing:heard:late_cur'] = m.id; const who = bringerOf(s, m)!;
        expect(asks(s, who).map(a => a.scene), m.id).toContain(`ou_late_${m.id}`); expect(opportunities(s).some(r => r.id === 'late')).toBe(true);
        answer(s, i); expect(s.flags[`outing:heard:late_${m.id}`]).toBe(m.ways[i].id);
        expect(lateDue(deserialize(serialize(s, 0)))).toBeUndefined(); expect(asks(s, who).map(a => a.id)).not.toContain(`late_${m.id}`);
      }
    }
  });
  it('comes seldom, seldomer with age, waits when ignored, and never repeats', () => {
    const s = full(49); s.hero.race = 'elf';   // only the long-lived see two hundred
    season(s); expect(lateDue(s)).toBeUndefined();
    for (let i = 0; i < 4; i++) season(s); const first = lateDue(s)!.id; for (let i = 0; i < 40; i++) season(s); expect(lateDue(s)!.id).toBe(first);
    const seen: { id: string; age: number }[] = [];
    for (let i = 0; i < 160 * 4; i++) { const m = lateDue(s); if (m) { seen.push({ id: m.id, age: s.hero.ageSeasons / 4 }); answer(s, 0); } season(s); }
    expect(new Set(seen.map(x => x.id)).size).toBe(seen.length); expect(seen.length).toBeGreaterThanOrEqual(11);
    // spread over the whole life: something still comes in each later half-century
    for (const from of [80, 130, 170]) expect(seen.some(x => x.age >= from && x.age < from + 50), `after ${from}`).toBe(true);
    seen.slice(1).forEach((x, i) => expect(x.age - seen[i].age).toBeGreaterThanOrEqual(lateGap(seen[i].age)));
  });
  it('grows from history: a hero with none is brought little, and old lives nothing', () => {
    const bare = newOpeningRun({ seed: 5 }, metaFor('all')); bare.location = 'millbrook'; bare.status = 'active'; bare.hero.ageSeasons = 200; bare.sys.outings = { v: 1 } as never;
    season(bare); expect(lateDue(bare)).toBeUndefined();
    const old = newRun({ mode: 'custom', seed: 5, class: 'wizard', race: 'human', startAge: 16 }, metaFor('all')); old.location = 'millbrook'; old.hero.ageSeasons = 300; old.sys.outings = { v: 1 } as never; season(old); expect(lateDue(old)).toBeUndefined();
  });
});
