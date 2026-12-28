import { describe, it, expect } from 'vitest';
import { lineTone, newLines } from './fightFeedback';

describe('fight feedback', () => {
  it('tells what was dealt, taken and healed', () => {
    expect(lineTone('Ada: Spark hits Grave Robber for 7.', 'Ada', 'Grave Robber')).toBe('dealt');
    expect(lineTone('Grave Robber: Slash hits Ada for 5, a critical blow.', 'Ada', 'Grave Robber')).toBe('taken');
    expect(lineTone('Fang: Bite hits Grave Robber for 3.', 'Ada', 'Grave Robber', 'Fang')).toBe('dealt');
    expect(lineTone('Ada recovers 9.', 'Ada', 'Grave Robber')).toBe('heal');
    expect(lineTone('Grave Robber: Slash misses.', 'Ada', 'Grave Robber')).toBe('warn');
    expect(lineTone('Ada guards.', 'Ada', 'Grave Robber')).toBe('plain');
  });
  it('counts only the lines that are new, even once old ones have scrolled off', () => {
    expect(newLines(undefined, ['a'])).toBe(0);
    expect(newLines(['a', 'b'], ['a', 'b', 'c'])).toBe(1);
    expect(newLines(['a', 'b', 'c'], ['b', 'c', 'd', 'e'])).toBe(2);
    expect(newLines(['a'], ['a'])).toBe(0);
  });
});
