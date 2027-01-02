import { beforeAll, describe, expect, it } from 'vitest';
import { advanceMinutes, all, newCtx, newRun, type RunState } from '../../core';
import { boot } from '../../core/boot';
import { deserialize, serialize } from '../../core/save';
import { metaFor } from '../../sim/sim';
import { newOpeningRun } from '../awakening/opening';
import { TIES } from '../../data/outings/trust.table';
import { opportunities } from './list';
import { apply, asks } from './rules';
import { backers, mendFlag, trustDue, trustFlag } from './trust';
import { HOW_COIN } from './roles';
import { read } from './state';

beforeAll(() => { expect(boot()).toEqual([]); });
const adult = () => { const s = newOpeningRun({ seed: 5 }, metaFor('all')); s.location = 'millbrook'; s.hero.ageSeasons = 100; s.gold = 100; s.sys.outings = { v: 1 } as never; return s; };
const go = (s: RunState, step: string) => apply(s, step, newCtx({ source: 'test' }));
const feel = (s: RunState, npc: string, value: number) => { s.relations[npc] = { value, tags: [], lastTurn: s.clock.turn } as never; };
const rows = (s: RunState, npc: string) => asks(s, npc).filter(a => a.id.startsWith('trust_')).map(a => a.scene);

describe('how you have treated people', () => {
  it('has every scene, and every way does something once', () => {
    for (const t of TIES) for (const side of ['warm', 'cool'] as const) {
      expect(all('event').some(e => e.id === `ou_trust_${t.key}_${side}`)).toBe(true);
      for (const w of t[side].ways) {
        const s = adult(); feel(s, t.npc, side === 'warm' ? 40 : -10); s.flags[`outing:helped:${t.key}`] = true;
        expect(rows(s, t.npc)).toEqual([`ou_trust_${t.key}_${side}`]);
        const before = JSON.stringify(s); go(s, `trust.${t.key}.${w.id}`); expect(JSON.stringify(s)).not.toBe(before);
        const after = deserialize(serialize(s, 0)); expect(rows(after, t.npc)).toEqual([]);
        const again = JSON.stringify(after); go(after, `trust.${t.key}.${w.id}`); expect(JSON.stringify(after)).toBe(again);
      }
    }
  });
  it('a high number without help given opens nothing, and children and old lives are not asked', () => {
    const s = adult(); feel(s, 'hl_miller_odo', 60); expect(trustDue(s, read(s))).toEqual([]);
    const child = adult(); child.hero.ageSeasons = 48; feel(child, 'hl_miller_odo', -30); expect(trustDue(child, read(child))).toEqual([]);
    const old = newRun({ mode: 'custom', seed: 5, class: 'wizard', race: 'human', startAge: 16 }, metaFor('all')); old.location = 'millbrook'; feel(old, 'hl_miller_odo', -30); expect(trustDue(old, read(old))).toEqual([]);
  });
  it('a wrong deed closes what a good name would open, and amends reopen it', () => {
    const s = adult(); feel(s, 'hl_herbalist_wren', 40); s.flags['outing:helped:wren'] = true; s.sys.outings = { v: 1, otter: { step: 2, pick: 'flush' } } as never;
    expect(rows(s, 'hl_herbalist_wren')).toEqual(['ou_trust_wren_cool']); expect(opportunities(s).some(r => r.id === 'trust_wren')).toBe(true);
    go(s, 'trust.wren.amends'); expect(s.flags[mendFlag('wren')]).toBe('amends'); expect(rows(s, 'hl_herbalist_wren')).toEqual(['ou_trust_wren_warm']);
  });
  it('standing by it makes them slower to trust, not closed for good', () => {
    const s = adult(); feel(s, 'hl_reeve_hollis', -10); go(s, 'trust.hollis.stand'); s.flags['outing:helped:hollis'] = true;
    feel(s, 'hl_reeve_hollis', 40); expect(rows(s, 'hl_reeve_hollis')).toEqual([]); feel(s, 'hl_reeve_hollis', 50); expect(rows(s, 'hl_reeve_hollis')).toEqual(['ou_trust_hollis_warm']);
  });
  it('two who have let you in turn out for a public work', () => {
    const s = adult(); s.hero.ageSeasons = 144; s.flags['outing:helped:odo'] = true; s.flags[trustFlag('odo')] = 'share'; s.flags[trustFlag('wren')] = 'lore'; expect(backers(s)).toHaveLength(2);
    go(s, 'work.bridge.stone'); const t = s.clock.turn; while (s.clock.turn === t) { s.clock.turn++; } const gold = s.gold; go(s, 'work.bridge.coin'); expect(gold - s.gold).toBe(HOW_COIN / 2);
  });
});

describe('word reaches a grown hero who has done nothing yet', () => {
  it('a matter comes up, is said once, and one person with something for them is named', () => {
    const s = newOpeningRun({ seed: 5 }, metaFor('all')); s.location = 'millbrook'; s.status = 'active'; s.hero.ageSeasons = 64;
    const season = () => { const t = s.clock.turn; while (s.clock.turn === t) advanceMinutes(s, 24 * 60); s.location = 'millbrook'; s.status = 'active'; };
    season(); expect(s.log.filter(l => l.text.startsWith('Word in Millbrook:'))).toHaveLength(1); expect(opportunities(s).some(r => r.id === 'sit')).toBe(true);
    season(); expect(s.log.filter(l => l.text.startsWith('Word in Millbrook:'))).toHaveLength(1);
    feel(s, 'hl_miller_odo', 45); s.flags['outing:helped:odo'] = true; season(); season();
    expect(s.log.filter(l => /has something to ask you/.test(l.text))).toHaveLength(1);
  });
});
