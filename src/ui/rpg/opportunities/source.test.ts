import { describe, it, expect } from 'vitest';
import { SAMPLE, currentOpportunities, ordered } from './source';
import type { RunState } from '../../../core';

const s = {} as RunState;
describe('opportunities', () => {
  it('a real build lists no made-up work; samples only when asked for', () => {
    expect(currentOpportunities(s, '')).toEqual([]);
    expect(currentOpportunities(s, '?sample=opportunities')).toBe(SAMPLE);
  });
  it('puts what is under way and open first, and never changes the list given', () => {
    const before = SAMPLE.map(o => o.id);
    expect(ordered(SAMPLE, 'millbrook').map(o => o.state)).toEqual(['active', 'open', 'locked', 'waiting']);
    expect(SAMPLE.map(o => o.id)).toEqual(before);
  });
});
