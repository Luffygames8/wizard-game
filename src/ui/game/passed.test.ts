import { describe, it, expect } from 'vitest';
import { passedNotice } from './passed';

const base = { msg: 'You drill your forms.', stored: false, seasonBefore: 'spring', season: 'spring' };
describe('saying that time has passed', () => {
  it('says nothing for anything under a day', () => expect(passedNotice({ ...base, minutes: 23 * 60 })).toBeNull());
  it('gives the result and the days', () => expect(passedNotice({ ...base, minutes: 23 * 24 * 60 })).toBe('You drill your forms. 23 days passed.'));
  it('names a new season, and does not repeat what the log already announced', () => expect(passedNotice({ ...base, stored: true, minutes: 1440, season: 'summer' })).toBe('A day passed. It is now summer.'));
  it('says what the days gave', () => expect(passedNotice({ ...base, stored: true, minutes: 2880, notes: ['+18 martial XP'] })).toBe('2 days passed. +18 martial XP.'));
});
