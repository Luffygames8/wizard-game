import { describe, expect, it } from 'vitest';
import type { RunState } from '../../core';
import { shown } from './shown';

const life = (opening: boolean) => ({ flags: opening ? { 'opening:life': true } : {} }) as unknown as RunState;
describe('the name on screen', () => {
  it('says guardian in a New Life save and leaves other lives alone', () => {
    expect(shown(life(true), 'Closer to Korri (your parent).')).toBe('Closer to Korri (your guardian).');
    expect(shown(life(false), 'Korri (your parent)')).toBe('Korri (your parent)');
  });
});
