/** A save waiting on a scene this build lacks still loads and stays playable (docs/P2B2_SPEC.md, criterion 1). */
import { describe, it, expect } from 'vitest';
import { boot } from '../boot';
import { choiceViews, deserialize, newRun, pumpQueue, serialize, startEvent } from '..';
import { metaFor } from '../../sim/sim';

boot();
const run = () => newRun({ mode: 'custom', seed: 3, race: 'human', startAge: 10 }, metaFor('all'));

describe('an unknown pending scene', () => {
  it('is dropped on load, waiting or answered, and nothing else changes', () => {
    for (const result of [undefined, { text: 'done', notes: [], tone: 'info' as const }]) {
      const s = run(); const clean = JSON.parse(serialize(s, 0)).run; delete clean.pending;
      s.pending = { id: 'removed_by_a_rollback', ...(result ? { result } : {}) };
      const t = deserialize(serialize(s, 0)); expect(t.pending).toBeUndefined(); expect(JSON.parse(serialize(t, 0)).run).toEqual(clean);
    }
  });
  it('leaves a queued known scene to open afterwards', () => {
    const s = run(); s.pending = { id: 'removed_by_a_rollback' }; s.queue = ['o_look_road'];
    const t = deserialize(serialize(s, 0)); expect(t.pending).toBeUndefined(); expect(t.queue).toEqual(['o_look_road']); pumpQueue(t); expect(t.pending?.id).toBe('o_look_road');
  });
  it('a known scene is kept as it was', () => {
    const s = run(); startEvent(s, 'o_look_road'); const t = deserialize(serialize(s, 0)); expect(t.pending).toEqual(s.pending); expect(choiceViews(t).length).toBe(1);
  });
});
