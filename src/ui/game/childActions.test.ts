import { describe, it, expect } from 'vitest';
import { actionMenu } from '../../core';
import { boot } from '../../core/boot';
import { newRun } from '../../core/run';
import { metaFor } from '../../sim/sim';
import { foldChildRefusals } from './childActions';

boot();
describe('a child\u2019s action list', () => {
  it('folds away only the grown-up refusals, and nothing that can be done', () => {
    const s = newRun({ mode: 'custom', seed: 9, class: 'wizard', race: 'human', startAge: 10 }, metaFor('all'));
    const list = actionMenu(s); const { shown, folded } = foldChildRefusals(list);
    expect(folded).toBeGreaterThan(0);
    expect(shown.length + folded).toBe(list.length);
    expect(shown.filter(a => a.ok)).toEqual(list.filter(a => a.ok));
  });
});
