/** Shared by the command combat tests: a grown life of the integrated rules and a way to start a fight directly. */
import { applyEffects, newCtx, type RunState } from '../../../core';
import { registerTrigger } from '../../../core/commands';
import { newOpeningRun } from '../../awakening/opening';
import { ensureBoot, metaFor } from '../../../sim/sim';

ensureBoot();
registerTrigger('test:fight', (s, [enemies, deadly]) => {
  for (const enemy of enemies as string[]) applyEffects(s, [{ op: 'combat', enemy, deadly: !!deadly } as never], newCtx({ source: 'test' }));
  return { ok: true };
});

registerTrigger('test:ambush', s => { applyEffects(s, [{ op: 'combat', enemy: 'wolf', context: 'assassination' } as never], newCtx({ source: 'test' })); return { ok: true }; });

export function life(seed = 7, age = 100): RunState {
  const s = newOpeningRun({ seed, family: 'peasant' }, metaFor('all'));
  s.flags['combat:command'] = true;
  s.hero.ageSeasons = age; s.status = 'active'; delete s.pending; s.queue = [];
  s.res.health = { cur: 100, max: 100 };
  s.runId = 'replay';   // the only thing about a new life that is not seeded
  return s;
}
