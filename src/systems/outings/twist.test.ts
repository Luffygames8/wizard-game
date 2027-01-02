import { beforeAll, describe, expect, it } from 'vitest';
import { all, choiceViews, newCtx, newRun, startEvent, tracks, type RunState } from '../../core';
import { boot } from '../../core/boot';
import { deserialize, serialize } from '../../core/save';
import { metaFor } from '../../sim/sim';
import { newOpeningRun } from '../awakening/opening';
import { TWISTS } from '../../data/outings/twist.table';
import { WORK } from './grown';
import { apply, lookScene } from './rules';
import { due, twisted } from './twist';
import { read } from './state';

beforeAll(() => { expect(boot()).toEqual([]); });
const adult = () => { const s = newOpeningRun({ seed: 5 }, metaFor('all')); s.location = 'millbrook'; s.status = 'active'; s.hero.ageSeasons = 100; s.gold = 50; s.sys.outings = { v: 1 } as never; return s; };
const go = (s: RunState, step: string) => apply(s, step, newCtx({ source: 'test' }));
/** start the job a twist belongs to, in a season that brings the complication */
function at(key: string) {
  const s = adult(); const [job, what] = key.split('_');
  const npc = { wren: 'hl_herbalist_wren', hollis: 'hl_reeve_hollis', bramble: 'hl_tamer_bramble' }[what];
  s.sys.outings = (job === 'round' ? { v: 1, round: { n: 1, to: npc, given: false } } : job === 'pick' ? { v: 1, basket: { n: 1, want: what, got: false } } : { v: 1, grown: { work: { n: WORK.findIndex(w => w.id === what), stage: 1 }, ch: {} } }) as never;
  while (!due(s, key)) s.clock.turn++;
  return s;
}
const advanced = (s: RunState, key: string) => { const o = read(s); return key.startsWith('round') ? o.round.given : key.startsWith('pick') ? o.basket.got : o.grown.work.stage === 2; };

describe('the jobs that come round', () => {
  it('has a scene for each, a way open to anyone, and every way carries the job on', () => {
    for (const t of TWISTS) {
      expect(all('event').some(e => e.id === `ou_twist_${t.key}`), t.key).toBe(true);
      expect(t.ways.some(w => !w.needs), t.key).toBe(true);
      t.ways.forEach((w, i) => {
        const s = at(t.key); go(s, `twist.${t.key}.${i}`); expect(advanced(s, t.key), `${t.key} ${i}`).toBe(true);
        const later = deserialize(serialize(s, 0)); later.clock.turn += 1; expect(due(later, t.key)).toBe(false);
        later.clock.turn += 40; let again = false; for (let n = 0; n < 12; n++, later.clock.turn++) again ||= due(later, t.key); expect(again).toBe(!w.solves);
      });
    }
  });
  it('comes about every other season, the same after a reload', () => {
    const s = adult(); let n = 0;
    for (let i = 0; i < 40; i++, s.clock.turn++) { if (due(s, 'round_wren')) n++; expect(twisted(deserialize(serialize(s, 0)), 'round_wren', 'plain')).toBe(twisted(s, 'round_wren', 'plain')); }
    expect(n).toBeGreaterThan(10); expect(n).toBeLessThan(30);
  });
  it('shows a way of skill or friendship only to one who has it', () => {
    const s = at('pick_yarrow'); const labels = () => { s.pending = undefined as never; startEvent(s, 'ou_twist_pick_yarrow'); return choiceViews(s).map(c => c.text); };
    expect(labels()).toHaveLength(1);
    tracks(s).alchemy = { system: 'alchemy', rank: 1, xp: 0 } as never; s.flags['outing:helped:bramble'] = true; expect(labels()).toHaveLength(3);
  });
  it('children and old lives get the plain jobs', () => {
    const child = adult(); child.hero.ageSeasons = 48; const old = newRun({ mode: 'custom', seed: 5, class: 'wizard', race: 'human', startAge: 16 }, metaFor('all'));
    for (const s of [child, old]) for (let i = 0; i < 8; i++, s.clock.turn++) for (const t of TWISTS) expect(due(s, t.key)).toBe(false);
  });
  it('a scene at a spot takes the complication in its season', () => { const s = at('pick_sage'); expect(lookScene(s, 'sage_clearing')).toBe('ou_twist_pick_sage'); });
});
