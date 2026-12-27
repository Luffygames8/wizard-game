/** S18 criterion 4: an ordinary life, an opening life and a new standard life in three slots load as what they were; loading one changes nothing in the others. */
import { expect, it } from 'vitest';
import { loadRun, memoryStorage, newRun, saveRun, serialize, SAVE_VERSION } from '../../core';
import { ensureBoot, metaFor } from '../../sim/sim';
import { newChild } from '../../sim/childDriver';
import { describeSlots } from './saves';

ensureBoot();
it('keeps each slot by its own rules', () => {
  const store = memoryStorage();
  const ordinary = newRun({ mode: 'custom', seed: 11, startAge: 22, class: 'wizard', race: 'human' }, metaFor('all'));
  const opening = newChild(12, 'peasant', metaFor('all'));
  const fresh = newChild(13, 'peasant', metaFor('all'));
  saveRun(store, '1', ordinary); saveRun(store, '2', opening); saveRun(store, '3', fresh);
  const before = (['1', '2', '3'] as const).map(k => serialize(loadRun(store, k)!, 1));
  const [a, b, c] = (['1', '2', '3'] as const).map(k => loadRun(store, k)!);
  expect(a.flags['opening:life']).toBeFalsy(); expect(a.hero.class).toBe('wizard'); expect(a.sys.awakening).toBeUndefined();
  expect(b.flags['opening:life']).toBe(true); expect(c.flags['opening:life']).toBe(true);
  expect(describeSlots(store).filter(x => x.state === 'ok')).toHaveLength(3);
  expect((['1', '2', '3'] as const).map(k => serialize(loadRun(store, k)!, 1))).toEqual(before);
  expect(SAVE_VERSION).toBe(13);
});
