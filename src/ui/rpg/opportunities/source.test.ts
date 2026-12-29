import { describe, it, expect } from 'vitest';
import { boot } from '../../../core/boot';
import { newOpeningRun } from '../../../systems/awakening';
import { currentOpportunities, ordered, type Opportunity , rowPerson } from './source';

boot();
const o = (id: string, state: Opportunity['state'], place = 'millbrook'): Opportunity => ({ id, kind: 'errand', title: id, place, where: '', state });

describe('opportunities', () => {
  it('a new life has come across nothing, so no menu entry', () => {
    expect(currentOpportunities(newOpeningRun({ seed: 1 }))).toEqual([]);
  });
  it('lists what the hero has come across', () => {
    const s = newOpeningRun({ seed: 1 }); s.sys.outings = { stones: ['x'] };
    expect(currentOpportunities(s).map(x => x.id)).toContain('stones');
  });
  it('puts what is under way and open first, here before elsewhere, and never changes the list given', () => {
    const list = [o('d', 'done'), o('b', 'open', 'away'), o('c', 'locked'), o('e', 'waiting'), o('a', 'open'), o('f', 'active')];
    const before = list.map(x => x.id);
    expect(ordered(list, 'millbrook').map(x => x.id)).toEqual(['f', 'a', 'b', 'c', 'e', 'd']);
    expect(list.map(x => x.id)).toEqual(before);
  });
});

describe('who a row means', () => {
  const s = { npcs: { odo: { id: 'odo', name: 'Odo Brakes' }, wren: { id: 'wren', name: 'Wren Ashby' } } } as never;
  const row = (where: string) => ({ where, person: { id: 'odo', name: 'Odo Brakes' } }) as never;
  it('is the one the words send you to, and otherwise the one who gave it', () => {
    expect(rowPerson(s, row('Take the parcel to Wren Ashby'))?.id).toBe('wren');
    expect(rowPerson(s, row('At his stall'))?.id).toBe('odo');
  });
});
