import { beforeAll, describe, expect, it } from 'vitest';
import { advanceMinutes, newCtx, newRun, type RunState } from '../../core';
import { boot } from '../../core/boot';
import { deserialize, serialize } from '../../core/save';
import { metaFor } from '../../sim/sim';
import { newOpeningRun } from '../awakening/opening';
import { apply, asks } from './rules';
import { trustDue } from './trust';
import { read } from './state';

beforeAll(() => { expect(boot()).toEqual([]); });
const adult = () => { const s = newOpeningRun({ seed: 5 }, metaFor('all')); s.location = 'millbrook'; s.status = 'active'; s.hero.ageSeasons = 100; s.sys.outings = { v: 1 } as never; return s; };
const season = (s: RunState) => { const t = s.clock.turn; while (s.clock.turn === t) advanceMinutes(s, 24 * 60); s.location = 'millbrook'; s.status = 'active'; };
const die = (s: RunState, id: string) => { s.npcs[id].alive = false; s.npcs[id].diedTurn = s.clock.turn; };
const H = 'hl_reeve_hollis';

describe('the town goes on', () => {
  it('someone takes up the place two seasons later, once, knowing the hero a little', () => {
    const s = adult(); s.relations[H] = { value: 60, loyalty: 10, tags: ['rival'], lastTurn: 0 }; s.flags['outing:heard:trust_hollis'] = 'debts'; die(s, H);
    season(s); expect(s.npcs[H].alive).toBe(false); season(s);
    const now = deserialize(serialize(s, 0));
    expect(now.npcs[H]).toMatchObject({ alive: true, name: 'Reeve Ada Hollis' }); expect(now.npcs[H].diedTurn).toBeUndefined();
    expect(now.relations[H]).toMatchObject({ value: 20, tags: [] }); expect(now.flags['outing:heard:trust_hollis']).toBeUndefined();
    expect(now.log.filter(l => /has taken over the town seal/.test(l.text))).toHaveLength(1);
    season(now); expect(now.log.filter(l => /has taken over the town seal/.test(l.text))).toHaveLength(1);
    expect(asks(now, H).map(a => a.id)).toEqual(expect.arrayContaining(['work', 'heir_hollis']));
    const gold = now.gold; apply(now, 'heir.hollis.old', newCtx({ source: 'test' })); expect(now.gold - gold).toBe(20);
    expect(asks(now, H).map(a => a.id)).not.toContain('heir_hollis');
  });
  it('comes back in Millbrook at their own work, with an old quarrel left behind and names that alternate', () => {
    const s = adult(), id = 'hl_miller_odo'; s.sys.outings = { v: 1, sit: { done: { water2: { pick: 'sign', at: 0 } } } } as never;
    s.npcs[id].role = 'retired'; s.npcs[id].location = 'solmere'; s.flags.custodian = id; die(s, id); season(s); season(s);
    expect(s.npcs[id]).toMatchObject({ role: 'merchant', location: 'millbrook', name: 'Odo Brakes the Younger' }); expect(s.flags.custodian).toBeUndefined();
    expect(trustDue(s, read(s)).filter(d => d.side === 'cool' && d.tie.key === 'odo')).toEqual([]);
    die(s, id); season(s); season(s); expect(s.npcs[id].name).toBe('Odo Brakes');
  });
  it('offers no memory shared with the one before', () => {
    const s = adult(), id = 'hl_miller_odo'; s.sys.outings = { v: 1, story: { odo: 3 } } as never; s.flags['temper:path:bold'] = true; s.flags['outing:story:odo'] = 'first';
    expect(asks(s, id).map(a => a.id)).toEqual(expect.arrayContaining(['path_bold', 'chapter_odo']));
    die(s, id); season(s); season(s);
    for (const a of asks(s, id).map(x => x.id)) expect(a).not.toMatch(/^(path_|chapter_)/);
    expect(s.flags['outing:story:odo']).toBeUndefined();
  });
  it('old lives keep their dead', () => {
    const s = newRun({ mode: 'custom', seed: 5, class: 'wizard', race: 'human', startAge: 16 }, metaFor('all')); s.location = 'millbrook'; newCtx({ source: 'test' });
    die(s, H); season(s); season(s); season(s); expect(s.npcs[H].alive).toBe(false);
  });
  it('a betrayal is not laid at the hero’s door, but a deed still is', () => {
    const s = adult(); s.relations['hl_miller_odo'] = { value: -50, loyalty: 0, tags: ['betrayed'], lastTurn: 0 };
    expect(trustDue(s, read(s))).toEqual([]);
    s.sys.outings = { v: 1, sit: { done: { water2: { pick: 'sign', at: 0 } } } } as never; expect(trustDue(s, read(s)).map(d => d.side)).toContain('cool');
  });
});

describe('a child of the town', () => {
  it('is brought matters from eleven without having run an errand', () => {
    const s = newOpeningRun({ seed: 5 }, metaFor('all')); s.location = 'millbrook'; s.status = 'active'; s.hero.ageSeasons = 44; delete s.sys.outings;
    season(s); expect(s.log.some(l => l.text.startsWith('Word in Millbrook:'))).toBe(true);
  });
});
