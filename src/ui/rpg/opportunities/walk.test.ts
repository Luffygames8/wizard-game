import { beforeAll, describe, expect, it } from 'vitest';
import { boot } from '../../../core/boot';
import { mapById } from '../../../systems/spatial';
import { CHAPTERS, WORK } from '../../../systems/outings/grown';
import { STORIES } from '../../../systems/outings/stories';
import { newRun, calendar, type RunState } from '../../../core';
import { metaFor } from '../../../sim/sim';
import { currentOpportunities } from './source';
import { ARRIVE, mapOfSpot, spotsFor, walkFor } from './walk';

describe('walking to a place a row names', () => {
  beforeAll(() => { boot(); });
  it('every story, chapter and town-work place leads to its own spot', () => {
    for (const t of [...STORIES, ...CHAPTERS, ...WORK]) expect(spotsFor(t.place), t.place).toContain(t.spot);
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
