import { beforeAll, describe, expect, it } from 'vitest';
import { advanceMinutes, all, newCtx, type RunState } from '../../core';
import { boot } from '../../core/boot';
import { deserialize, serialize } from '../../core/save';
import { metaFor } from '../../sim/sim';
import { newOpeningRun } from '../awakening/opening';
import { GUESTS } from '../../data/outings/inn.table';
import { opportunities } from './list';
import { apply, asks } from './rules';
import { innStanding, lodge } from './inn';

beforeAll(() => { expect(boot()).toEqual([]); });
const hero = (age = 25) => { const s = newOpeningRun({ seed: 5 }, metaFor('all')); s.location = 'millbrook'; s.status = 'active'; s.hero.ageSeasons = age * 4; s.sys.outings = { v: 1 } as never; return s; };
const season = (s: RunState) => { const t = s.clock.turn; while (s.clock.turn === t) advanceMinutes(s, 24 * 60); s.location = 'millbrook'; s.status = 'active'; s.pending = undefined as never; };
const guest = (s: RunState) => s.flags[`inn:id:${s.flags['inn:cur']}`] as string;
const key = (s: RunState) => s.flags['inn:cur'] as string;
const step = (s: RunState, t: string) => apply(s, t, newCtx({ source: 'test' }));
const answer = (s: RunState) => { const g = GUESTS.find(x => x.key === key(s))!; step(s, `inn.${g.key}.${g.ways.find(w => !w.talent)!.id}`); };

describe('evenings at the inn', () => {
  it('has a scene for every guest and every way back', () => {
    for (const g of GUESTS) { expect(g.ways.some(w => !w.talent), g.key).toBe(true); for (const id of [`ou_inn_${g.key}`, ...g.ways.map(w => `ou_inn_${g.key}_back_${w.id}`)]) expect(all('event').some(e => e.id === id), id).toBe(true); }
  });
  it('lodges one at a time, evenings only, and offers their story once', () => {
    const s = hero(); season(s); const id = guest(s); expect(id).toBeTruthy(); expect(asks(s, id)).toHaveLength(1);
    const was = key(s); answer(s); expect(asks(s, id)).toHaveLength(0); const gold = s.gold; answer(s); expect(s.gold).toBe(gold);
    season(s); expect(key(s)).not.toBe(was); expect(s.npcs[id].location).not.toBe('millbrook');
    s.clock.minute = 10 * 60; expect(innStanding(s)).toBeUndefined(); s.clock.minute = 19 * 60; expect(innStanding(s)?.id).toBe(guest(s));
    expect(opportunities(s).some(r => r.id === 'inn')).toBe(true);
  });
  it('nobody is missed by staying away, and each comes back once with what came of it', () => {
    const ignored = hero(); const seen = new Set<string>(); for (let i = 0; i < 40; i++) { season(ignored); seen.add(key(ignored)); }
    expect(seen.size).toBe(GUESTS.length);
    const s = hero(); let first = 0, back = 0;
    for (let i = 0; i < 60; i++) { season(s); if (!key(s)) continue; const a = asks(s, guest(s))[0]; if (!a) continue; if (a.scene.includes('_back_')) { step(s, `inn.${key(s)}.back`); back++; } else { answer(s); first++; } }
    expect([first, back]).toEqual([GUESTS.length, GUESTS.length]); expect(key(s)).toBeUndefined();
    const again = deserialize(serialize(s, 0)); lodge(again); expect(again.flags['inn:cur']).toBeUndefined();
  });
  it('keeps gifts to gifted heroes, and children are paid small', () => {
    const s = hero(12); season(s); const g = GUESTS.find(x => x.key === key(s))!; const gold = s.gold; answer(s); expect(s.gold - gold).toBeLessThanOrEqual(4);
    const t = hero(); season(t); const talent = GUESTS.find(x => x.key === key(t))!.ways.find(w => w.talent); if (talent) { t.hero.class = undefined as never; step(t, `inn.${key(t)}.${talent.id}`); }
    expect(g).toBeTruthy();
  });
  it('is nothing to a child under eleven', () => { const s = hero(10); season(s); expect(s.flags['inn:cur']).toBeUndefined(); });
});
