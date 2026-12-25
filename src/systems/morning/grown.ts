/**
 * S7 "Sixteen" (opening-test lives only; docs/S7_SPEC.md): the visible end of childhood. It waits until nothing else is open, happens once, and asks for no calling.
 */
import { z } from 'zod';
import { ageYears, applyEffects, COMING_OF_AGE, isOpeningLife, log, newCtx, registerEffect, registerPostAction, startEvent, type RunState } from '../../core';
import { interestsView } from '../childhood';
import { awakeningState, CEREMONY_SITE } from '../awakening';

export const grownDue = (s: RunState) => isOpeningLife(s) && s.status === 'active' && !s.hero.class && !s.flags['grown:marked'] && ageYears(s) >= COMING_OF_AGE && !!awakeningState(s)?.people.hero;

export function installGrown(guardian: (s: RunState) => string | undefined) {
  const mark = (s: RunState) => {
    if (!grownDue(s) || s.pending || s.queue.length) return;
    const interests = interestsView(s).map(i => i.name.toLowerCase());
    const close = Object.entries(s.relations).filter(([id, r]) => r.value >= 25 && s.npcs[id]?.alive).sort((a, b) => b[1].value - a[1].value || (a[0] < b[0] ? -1 : 1)).slice(0, 3).map(([id]) => s.npcs[id].name);
    const who = guardian(s);
    applyEffects(s, [{ op: 'grownUp' }], newCtx({ source: 'grown' }));
    log(s, `Childhood is over.${interests.length ? ` You gave your afternoons to ${interests.join(', ')}.` : ''}${close.length ? ` Close to you: ${close.join(', ')}.` : ''}`, 'gold');
    const here = !!who && !!s.npcs[who]?.alive && s.npcs[who].location === CEREMONY_SITE.location && s.location === CEREMONY_SITE.location;
    startEvent(s, here ? 'gr_guardian' : 'gr_alone', here ? who : undefined);
  };
  registerEffect('grownDay', s => mark(s), { owner: 'morning', schema: z.object({ op: z.literal('grownDay') }).strict() });
  registerPostAction('grown', mark);
}
