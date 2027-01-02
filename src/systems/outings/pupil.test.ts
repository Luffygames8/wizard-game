import { beforeAll, describe, expect, it } from 'vitest';
import { advanceMinutes, choose, choiceViews, npcAge, startEvent, type RunState } from '../../core';
import { boot } from '../../core/boot';
import { deserialize, serialize } from '../../core/save';
import { metaFor } from '../../sim/sim';
import { newOpeningRun } from '../awakening/opening';
import { canTake, capacity, directApprentices } from '../social/lineage';
import { asks } from './rules';
import { successors } from '../succession';

beforeAll(() => { expect(boot()).toEqual([]); });
const H = 'hl_reeve_hollis';
const helper = (age = 30, rounds = 10) => { const s = newOpeningRun({ seed: 5 }, metaFor('all')); s.location = 'millbrook'; s.status = 'active'; s.hero.ageSeasons = age * 4; s.gold = 50; s.sys.outings = { v: 1, round: { n: rounds } } as never; return s; };
const season = (s: RunState) => { const t = s.clock.turn; while (s.clock.turn === t) advanceMinutes(s, 24 * 60); s.location = 'millbrook'; s.status = 'active'; s.pending = undefined as never; };
const take = (s: RunState) => { s.pending = undefined as never; startEvent(s, 'ou_pupil_take'); choose(s, choiceViews(s)[0].index); };

describe('an apprentice from town life', () => {
  it('is offered to a grown helper, taken on without Expert rank, lives at home, and the offer closes', () => {
    const s = helper(); expect(canTake(s)).not.toBe(true);
    season(s); expect(s.flags['town:takes_pupil']).toBe(true); expect(canTake(s)).toBe(true); expect(capacity(s)).toBe(1);
    expect(s.log.filter(l => /asking whether you would teach them/.test(l.text))).toHaveLength(1);
    expect(asks(s, H).map(a => a.id)).toContain('teach');
    s.location = 'solmere'; expect(canTake(s)).not.toBe(true); s.location = 'millbrook'; expect(canTake(s, 'hl_miller_odo')).not.toBe(true);
    take(s); expect(directApprentices(s)).toHaveLength(1); const child = directApprentices(s)[0]; expect(npcAge(s, child)).toBe(11); expect(child.young).toBe(true);
    for (let i = 0; i < 24; i++) season(s); expect(successors(s).map(n => n.id)).toContain(child.id); expect(canTake(s)).not.toBe(true);
    const now = deserialize(serialize(s, 0)); expect(directApprentices(now)).toHaveLength(1); expect(asks(now, H).map(a => a.id)).not.toContain('teach');
    const gold = now.gold; season(now); expect(now.log.some(l => /stipend/.test(l.text))).toBe(false); expect(gold).toBeGreaterThanOrEqual(0);
  });
  it('is not offered to the young, or to one the town has had little from', () => {
    for (const s of [helper(20), helper(30, 3)]) { season(s); expect(s.flags['town:takes_pupil']).toBeUndefined(); }
  });
});
