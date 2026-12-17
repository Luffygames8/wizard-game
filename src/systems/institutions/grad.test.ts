/** Roadmap §6.9 / Phase 4 done-when: graduation rank changes later opportunities (guild entry, mentors, jobs). */
import { it, expect, describe } from 'vitest';
import { boot } from '../../core/boot';
import { all } from '../../core/db';
import { newRun } from '../../core/run';
import { graduationRank } from './grad';
import { entryFee } from './guilds';
import { payFor } from './contracts';
import { mentorFor } from '../magic';

boot();
describe('graduation rank', () => {
  it('follows credits beyond the requirement, years repeated, misconduct and a mentor', () => {
    expect(graduationRank({ credits: 24, strikes: 0 }, 24)).toBe('pass');
    expect(graduationRank({ credits: 27, strikes: 0 }, 24)).toBe('merit');
    expect(graduationRank({ credits: 32, strikes: 0 }, 24)).toBe('honours');
    expect(graduationRank({ credits: 32, strikes: 0, heldBack: 1 }, 24)).toBe('pass');
    expect(graduationRank({ credits: 30, strikes: 1 }, 24)).toBe('merit');
    expect(graduationRank({ credits: 24, strikes: 0, mentor: 'x' }, 24)).toBe('merit');
  });
  it('changes later opportunities: guild entry fees, contract pay and mentor fees', () => {
    const life = (rank?: string) => {
      const s = newRun({ startAge: 22, mode: 'custom', seed: 5, class: 'wizard', race: 'human' });
      if (rank) { s.flags.graduated = true; s.flags.graduation_rank = rank; }
      s.location = all('location').find(l => l.services.some(x => x === 'academy' || x.startsWith('academy:')))!.id;
      return s;
    };
    const g = all('guild')[0]; const c = all('contract')[0];
    const none = life(), pass = life('pass'), merit = life('merit'), hon = life('honours');
    expect(entryFee(pass, g)).toBeLessThan(entryFee(none, g));
    expect(entryFee(hon, g)).toBeLessThan(entryFee(merit, g)); expect(entryFee(merit, g)).toBeLessThan(entryFee(pass, g));
    expect(payFor(hon, c)).toBeGreaterThan(payFor(pass, c));
    expect(mentorFor(hon, 'fire')!.cost).toBeLessThan(mentorFor(pass, 'fire')!.cost);
  });
});
