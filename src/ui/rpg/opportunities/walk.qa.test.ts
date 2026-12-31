import { beforeAll, describe, expect, it } from 'vitest';
import { boot } from '../../../core/boot';
import { advanceMinutes, calendar, doAction, HOUR, type RunState } from '../../../core';
import { metaFor } from '../../../sim/sim';
import { newOpeningRun } from '../../../systems/awakening/opening';
import { currentOpportunities, type Opportunity } from './source';
import { walkFor } from './walk';

/** The age-10 and person cases beside walk.test.ts's age-16 mark case. */
describe('a child walking to a person', () => {
  beforeAll(() => { boot(); });
  const midnightChild = () => {
    const s = newOpeningRun({ seed: 7 }, metaFor('all'));
    s.location = 'millbrook'; s.sys.spatial = { map: 'millbrook', x: 10, y: 20 };
    s.sys.outings = { v: 1 };
    advanceMinutes(s, ((24 - calendar(s).hour) % 24) * HOUR);
    return s;
  };
  const odoRow = (s: RunState) => currentOpportunities(s).find(o => o.title === 'Something in the mill race')!;

  it('at midnight offers Odo in the morning, looking changes nothing, and waiting only moves the clock', () => {
    const s = midnightChild();
    expect(Math.floor(s.hero.ageSeasons / 4)).toBe(10);
    expect(calendar(s).hour).toBe(0);
    const before = JSON.stringify(s);
    const walk = walkFor(s, odoRow(s), () => true);
    expect(walk).toMatchObject({ wait: true, place: { kind: 'npc' } });
    expect(JSON.stringify(s)).toBe(before);
    const kept = JSON.stringify([s.gold, s.hero, s.relations, s.clock.turn]);
    expect(doAction(s, 'spatial_wait', { until: 7 }).ok).toBe(true);
    expect(calendar(s).hour).toBe(7);
    expect(JSON.stringify([s.gold, s.hero, s.relations, s.clock.turn])).toBe(kept);
  });

  it('a lead that only works at night is walked to at once', () => {
    const s = midnightChild();
    // no real row is night-only today, so one is made up: nothing by this id is offered in the morning
    const night = { id: 'qa_night', place: 'millbrook', state: 'open', where: 'Below the orchard', title: 'x', at: { map: 'millbrook', mark: 'orchard_wall' } } as unknown as Opportunity;
    const walk = walkFor(s, night, () => true);
    expect(walk).toMatchObject({ label: 'Walk there' });
    expect(walk && 'wait' in walk).toBeFalsy();
  });
});
