import { beforeAll, describe, expect, it } from 'vitest';
import { boot } from '../../../core/boot';
import { mapById } from '../../../systems/spatial';
import { CHAPTERS, FINDS, WORK } from '../../../systems/outings/grown';
import { WHEEL_MILL, WHEEL_TRAIL } from '../../../systems/outings/wheel';
import { STORIES } from '../../../systems/outings/stories';
import { advanceMinutes, minutesUntilHour, newRun, calendar, type RunState } from '../../../core';
import { metaFor } from '../../../sim/sim';
import { currentOpportunities } from './source';
import { ARRIVE, mapOfSpot, spotsFor, walkFor } from './walk';

describe('walking to a place a row names', () => {
  beforeAll(() => { boot(); });
  it('every story, chapter and town-work place leads to its own spot', () => {
    for (const t of [...STORIES, ...CHAPTERS, ...WORK]) expect(spotsFor(t.place), t.place).toContain(t.spot);
  });
  it('so does every calling find, wheel step and other place the list names', () => {
    for (const f of FINDS) { expect(spotsFor(f.places[0]), f.places[0]).toContain(f.first); expect(spotsFor(f.places[1]), f.places[1]).toContain(f.second); }
    for (const t of [WHEEL_MILL, ...Object.values(WHEEL_TRAIL).flat()]) expect(spotsFor(t.place), t.place).toContain(t.spot);
    for (const [where, mark] of [['The old ward ring', 'marked_stone'], ['The back of the mill, by the water', 'mill_wall'], ['Try early morning, on the far bank', 'heron_reeds'],
      ['Try evening, under the bridge', 'bridge_shallows'], ['Try night, below the orchard', 'orchard_wall']]) expect(spotsFor(where), where).toContain(mark);
  });
  it('every spot offered is on the map it is said to be on', () => {
    for (const where of ['Behind the mill', 'Over the bridge', 'Under the willow', 'The south meadow', 'The waystation on the east road', 'Along the east road', 'The cart on the east road'])
      for (const m of spotsFor(where)!) expect(mapById(mapOfSpot(m))?.byId.has(m), m).toBe(true);
  });
});

describe('walking after a season has passed', () => {
  beforeAll(() => { boot(); });
  const at = (slot: number) => {
    const s = newRun({ mode: 'custom', seed: 7, class: 'wizard', race: 'human', startAge: 16 }, metaFor('all'));
    s.location = 'millbrook'; s.clock.slot = slot; s.clock.minute = 0;
    s.sys.spatial = { map: 'millbrook', x: 10, y: 20 };
    s.sys.outings = { round: { n: 3 }, basket: { n: 3 }, story: { odo: 1 } };
    return s;
  };
  it('waits for morning at midnight, without moving the clock just by looking', () => {
    const s = at(0), before = JSON.stringify(s);
    expect(calendar(s).hour).toBe(0);
    const row = currentOpportunities(s).find(o => o.id === 'story_odo')!;
    expect(walkFor(s, row, () => true)).toMatchObject({ wait: true, label: 'Walk there in the morning', place: { kind: 'mark', id: 'mill_wall' } });
    expect(JSON.stringify(s)).toBe(before);
    expect(ARRIVE).toBe(7);
  });
});

describe('walking to something that only happens later in the day', () => {
  beforeAll(() => { boot(); });
  it('offers to wait for it, without moving the clock just by looking', () => {
    const s = newRun({ mode: 'custom', seed: 7, class: 'wizard', race: 'human', startAge: 16 }, metaFor('all'));
    s.location = 'millbrook'; s.sys.spatial = { map: 'millbrook', x: 10, y: 20 };
    s.sys.outings = { round: { n: 0 }, basket: { n: 0 }, hints: ['frogs'], seen: [] };
    s.clock.slot = 0; s.clock.minute = 0; advanceMinutes(s, minutesUntilHour(s, 12));
    const before = JSON.stringify(s), row = currentOpportunities(s).find(o => o.id === 'sightings')!;
    expect(walkFor(s, row, () => true)).toMatchObject({ until: 17, label: 'Wait until 17:00 and walk there', place: { id: 'bridge_shallows' } });
    expect(JSON.stringify(s)).toBe(before);
  });
});

describe('walking to someone who stayed', () => {
  beforeAll(() => { boot(); });
  it('needs no earlier meeting, even in a life that did not start in Millbrook', () => {
    const s = newRun({ mode: 'custom', seed: 7, class: 'wizard', race: 'human', startAge: 16 }, metaFor('all'));
    s.location = 'millbrook'; s.sys.spatial = { map: 'millbrook', x: 10, y: 20 };
    s.clock.slot = 0; s.clock.minute = 0; advanceMinutes(s, minutesUntilHour(s, 12));
    const id = 'hl_miller_odo', row = { id: 'folk_x', kind: 'job' as const, title: 't', place: 'millbrook', where: 'Odo, by day', person: { id, name: 'Odo' }, state: 'open' as const };
    expect(walkFor(s, row, () => false)).toMatchObject({ place: { kind: 'npc', id } });
    expect(walkFor(s, { ...row, id: 'y' }, () => false)).toBeUndefined();
  });
});
