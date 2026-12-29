import { beforeAll, describe, expect, it } from 'vitest';
import { boot } from '../../core/boot';
import type { RunState } from '../../core';
import type { Opportunity } from '../rpg/opportunities/source';
import { planChanges, planLead, planSnapshot } from './afterPlan';

const row = (id: string, state: Opportunity['state'], place = 'millbrook'): Opportunity => ({ id, kind: 'job', title: id, place, where: '', state });
const life = (value: number) => ({ flags: {}, sys: {}, hero: { startAge: 10 }, clock: { turn: 0 }, relations: { a: { value } }, npcs: { a: { name: 'Wren' } } } as unknown as RunState);

describe('after planned time', () => {
  beforeAll(() => { boot(); });
  it('names who the child grew closer to, and nothing when nothing changed', () => {
    const before = planSnapshot(life(10));
    expect(planChanges(before, life(14))).toEqual(['Closer to Wren.']);
    expect(planChanges(before, life(10))).toEqual([]);
  });
  it('offers only what can be done here now, and a marked lead first', () => {
    expect(planLead([row('later', 'waiting'), row('away', 'open', 'elsewhere'), row('done', 'done')], 'millbrook')).toBeUndefined();
    expect(planLead([row('a', 'open'), row('b', 'active')], 'millbrook')?.id).toBe('b');
    expect(planLead([row('a', 'active'), { ...row('b', 'open'), lead: 'The wheel is stuck' } as Opportunity], 'millbrook')?.id).toBe('b');
  });
});
