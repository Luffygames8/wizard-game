import { beforeAll, describe, expect, it } from 'vitest';
import { all, advanceMinutes, calendar, doAction, HOUR, newCtx, newRun, seasonName, totalMinutes, type RunState } from '../../core';
import { boot } from '../../core/boot';
import { deserialize, serialize } from '../../core/save';
import { metaFor } from '../../sim/sim';
import { newOpeningRun } from '../awakening/opening';
import { ensureSpatial, mapById, spatial } from '../spatial';
import { SHELF, SHELF_AT, WILD } from '../../data/outings/wild.table';
import { opportunities } from './list';
import { apply, asks, lookScene } from './rules';
import { read } from './state';
import { lying, shelfDue, wildLook, WHERE } from './wild';

beforeAll(() => { expect(boot()).toEqual([]); });
const adult = () => { const s = newOpeningRun({ seed: 5 }, metaFor('all')); s.location = 'millbrook'; s.hero.ageSeasons = 20 * 4; s.sys.outings = { v: 1, stones: ['tree', 'east', 'north', 'west', 'ring'], seen: ['heron', 'frogs', 'fireflies'] } as never; return s; };
const go = (s: RunState, step: string) => apply(s, step, newCtx({ source: 'test' }));
const toHour = (s: RunState, h: number) => advanceMinutes(s, ((h - calendar(s).hour + 24) % 24) * HOUR);
const until = (s: RunState, ok: () => boolean) => { for (let i = 0; i < 2000 && !ok(); i++) advanceMinutes(s, 24 * HOUR); s.location = 'millbrook'; };

/** the start of the next such season, so setting the hour cannot run out of it */
const into = (s: RunState, season: string) => { until(s, () => seasonName(s) !== season); until(s, () => seasonName(s) === season); };

describe('what the seasons leave', () => {
  it('is whole: ids once, real places, five to a season, two different people and a keeping each', () => {
    expect(new Set(WILD.map(w => w.id)).size).toBe(WILD.length);
    for (const season of ['spring', 'summer', 'autumn', 'winter']) expect(WILD.filter(w => w.season === season).length).toBe(5);
    for (const w of WILD) {
      expect(mapById(w.map ?? 'millbrook')!.byId.get(w.mark)?.def.type, w.id).toBe('look'); expect(WHERE[w.mark], w.mark).toBeTruthy();
      expect(w.give[0][0]).not.toBe(w.give[1][0]); expect(all('event').some(e => e.id === `ou_wild_${w.id}`)).toBe(true);
    }
    for (const who of Object.keys(SHELF)) expect(WILD.filter(w => w.give.some(g => g[0] === who)).length, who).toBeGreaterThanOrEqual(SHELF_AT + 2);
  });
  it.each(WILD.map(w => [w.id, w] as const))('%s is found in its season and hour, given once', (_, w) => {
    const s = adult(); into(s, w.season); toHour(s, w.time === 'dawn' ? 6 : w.time === 'night' ? 22 : w.time === 'dusk' ? 18 : 12);
    const o = read(s); expect(seasonName(s), w.id).toBe(w.season);
    if (seasonName(s) !== w.season) return;
    expect(lying(s, o, w)).toBe(true); expect(wildLook(s, o, w.mark), w.id).toBe(`ou_wild_${w.id}`);
    expect(lookScene(s, w.mark), w.id).toBeTruthy();   // it, or older business at the same spot that comes first
    go(s, `wild.${w.id}.keep`); expect(read(s).wild!.got[w.id]).toBe('keep'); expect(wildLook(s, read(s), w.mark)).not.toBe(`ou_wild_${w.id}`);
    const t = totalMinutes(s); go(s, `wild.${w.id}.keep`); expect(totalMinutes(s)).toBe(t);
  });
  it('on a spot with nothing else to do, looking opens the find', () => {
    const s = adult(); into(s, 'spring'); toHour(s, 12); expect(lookScene(s, 'bridge_shallows')).toBe('ou_wild_spawn');
  });
  it('four things given to one person are shown once, with something back, and survive a reload', () => {
    let s = adult(); const mine = WILD.filter(w => w.give.some(g => g[0] === 'hollis')).slice(0, SHELF_AT);
    for (const w of mine) { into(s, w.season); toHour(s, w.time === 'dawn' ? 6 : w.time === 'night' ? 22 : w.time === 'dusk' ? 18 : 12); go(s, `wild.${w.id}.hollis`); }
    expect(Object.values(read(s).wild!.got).filter(x => x === 'hollis').length).toBe(SHELF_AT);
    expect(shelfDue(read(s), 'hl_reeve_hollis')).toBe('hollis'); expect(asks(s, 'hl_reeve_hollis').some(a => a.scene === 'ou_shelf_hollis')).toBe(true);
    const gold = s.gold; go(s, 'shelf.hollis'); expect(s.gold).toBe(gold + 8);
    s = deserialize(serialize(s, 0)); expect(shelfDue(read(s), 'hl_reeve_hollis')).toBeUndefined(); go(s, 'shelf.hollis'); expect(s.gold).toBe(gold + 8);
    expect(opportunities(s).find(r => r.id === 'wild')?.reward).toBe(`${SHELF_AT} of ${WILD.length} found`);
  });
  it('nothing is mentioned to a hero who has done nothing in town', () => { expect(opportunities(adult()).some(r => r.id === 'wild')).toBe(false); });
});

describe('town life makes a grown hero, not only a skilled one', () => {
  const xpOf = (s: RunState) => s.stats['charxp:exploration'] ?? 0;   // practising a discipline adds its own, counted apart
  it('a find is worth experience to a grown New Life hero and less to a child', () => {
    for (const [age, gained] of [[20, 50], [12, 30]] as const) {
      const s = adult(); s.hero.ageSeasons = age * 4; into(s, 'spring'); toHour(s, 12); const before = xpOf(s); go(s, 'wild.spawn.keep'); expect(xpOf(s) - before, `${age}`).toBe(gained);
    }
  });
});

describe('the glint where a find lies', () => {
  it('follows the season and goes once the find is had', () => {
    const s = adult(); into(s, 'spring'); toHour(s, 12);
    ensureSpatial(s); const t = spatial(s)!; t.map = 'millbrook'; t.x = 19; t.y = 17; t.facing = 's';
    expect(doAction(s, 'spatial_wait', { hours: 1 }).ok).toBe(true); expect(s.flags['scenery:glint_bridge_shallows']).toBe(true);
    go(s, 'wild.spawn.keep'); expect(doAction(s, 'spatial_wait', { hours: 1 }).ok).toBe(true); expect(s.flags['scenery:glint_bridge_shallows']).toBeUndefined();
  });
});
