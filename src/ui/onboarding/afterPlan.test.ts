import { beforeAll, describe, expect, it } from 'vitest';
import { boot } from '../../core/boot';
import type { RunState } from '../../core';
import type { Opportunity } from '../rpg/opportunities/source';
import { changes, finished, movedOn, noteOffered, offeredLeads, planLead, stepOf, snapshot } from './afterPlan';

const row = (id: string, state: Opportunity['state'], extra: object = {}): Opportunity => ({ id, kind: 'job', title: id, place: 'millbrook', where: '', state, ...extra });
const life = (value: number, gold = 0) => ({ flags: {}, sys: {}, hero: { startAge: 10 }, clock: { turn: 0 }, gold, inventory: [], relations: { a: { value } }, npcs: { a: { name: 'Wren' } } } as unknown as RunState);
const store = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); } }; };

describe('after planned time or an outing', () => {
  beforeAll(() => { boot(); });
  it('says what changed, and nothing when nothing did', () => {
    const before = snapshot(life(10));
    expect(changes(before, life(14, 5))).toEqual(['Gold +5.', 'Closer to Wren.']);
    expect(changes(before, life(10))).toEqual([]);
    expect(changes(before, life(7))).toEqual(['Further from Wren.']);
  });
  it('offers only what can be done here now, and a marked lead first', () => {
    expect(planLead([row('later', 'waiting'), row('away', 'open', { place: 'elsewhere' }), row('done', 'done')], 'millbrook')).toBeUndefined();
    expect(planLead([row('a', 'active'), row('b', 'open', { lead: 'The wheel is stuck' })], 'millbrook')?.id).toBe('b');
  });
  it('takes the lead offered longest ago, so several take turns', () => {
    const list = [row('a', 'open', { lead: 'x' }), row('b', 'open', { lead: 'y' })]; const s = store();
    const seen: string[] = [];
    for (let i = 0; i < 4; i++) { const id = planLead(list, 'millbrook', offeredLeads('r', s))!.id; seen.push(id); noteOffered('r', id, s); }
    expect(seen).toEqual(['a', 'b', 'a', 'b']);
  });
  it('notices an outing that has just finished', () => {
    expect(finished([row('a', 'active'), row('b', 'done')], [row('a', 'done'), row('b', 'done')]).map(o => o.id)).toEqual(['a']);
  });
});

describe('a suggestion passed over', () => {
  it('is made twice and then left to the list, until it has something new to say', () => {
    const row = { id: 'otter', kind: 'mystery', title: 't', place: 'millbrook', where: 'w', state: 'open', hint: 'a' } as const;
    expect(planLead([row], 'millbrook', [], { [stepOf(row)]: 1 })).toBe(row);
    expect(planLead([row], 'millbrook', [], { [stepOf(row)]: 2 })).toBeUndefined();
    expect(planLead([{ ...row, hint: 'b' }], 'millbrook', [], { [stepOf(row)]: 2 })).toBeDefined();
  });
});

describe('work that has just come under way', () => {
  const at = (id: string, state: 'open' | 'active', where: string) => ({ ...row(id, state), where });
  it('is noticed when taken on or when its next step moves, and not when nothing changed', () => {
    expect(movedOn([at('a', 'open', 'Odo')], [at('a', 'active', 'Nan')])?.id).toBe('a');
    expect(movedOn([at('a', 'active', 'Nan')], [at('a', 'active', 'Joss')])?.id).toBe('a');
    expect(movedOn([at('a', 'active', 'Nan')], [at('a', 'active', 'Nan')])).toBeUndefined();
    expect(movedOn([], [at('a', 'open', 'Nan')])).toBeUndefined();
  });
});
