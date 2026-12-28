/**
 * QA: a child who accepts an academy place leaves Millbrook before sixteen (docs/QA_CHILDHOOD.md). There is no walking map there and no "go home and sleep",
 * so the action list's "Let the season pass" is the way time moves. If it is ever withdrawn from children, this becomes a soft-lock.
 */
import { describe, expect, it } from 'vitest';
import { actionMenu, ageYears, doAction, type RunState } from '../core';
import { hasMap } from '../systems/spatial';
import { newOpeningRun } from '../systems/awakening';
import { openLetters } from '../systems/institutions/intake';
import { at, lesson, meetGuardian, meetTeacher, settle, tryInterest, liveOneWeek } from './childDriver';
import { ensureBoot, metaFor } from './sim';

ensureBoot();

/** The S18 life that was reported as never reaching sixteen (scripts/integrated-lives.ts, SEED_BASE=2000, first plan). */
function awayAtAcademy(): RunState {
  const s = newOpeningRun({ seed: 2100, race: 'human', family: 'destitute', background: 'street_urchin', flaw: 'indebted' }, metaFor('all'));
  at(s, 'millbrook', 19, 8); doAction(s, 'opening_wait_awakening'); doAction(s, 'opening_go_home'); settle(s);
  meetTeacher(s); meetGuardian(s); lesson(s); tryInterest(s, 'research');
  for (let i = 0; i < 700 && ageYears(s) < 16 && s.location === 'millbrook'; i++) {
    settle(s);
    for (const l of openLetters(s)) doAction(s, 'academy_set_out', { academy: l.academy });
    for (const a of ['academy_send_application', 'academy_trial']) { const o = actionMenu(s).find(x => x.id === a)?.options?.find(x => x.ok); if (o) doAction(s, a, o.params); }
    if (s.location === 'millbrook') liveOneWeek(s, 'research', true);
  }
  settle(s);
  return s;
}

describe('a child away at an academy', () => {
  it('can still grow up', () => {
    const s = awayAtAcademy();
    expect(s.location).not.toBe('millbrook');
    expect(ageYears(s)).toBeLessThan(16);
    expect(hasMap(s.location)).toBe(false);   // so the interface shows the action list, not the walking menu
    for (let i = 0; i < 40 && ageYears(s) < 16 && s.status === 'active'; i++) {
      settle(s);
      expect(actionMenu(s).find(a => a.id === 'end_season')?.ok).toBe(true);
      expect(doAction(s, 'end_season').ok).toBe(true);
    }
    expect(ageYears(s)).toBeGreaterThanOrEqual(16);
  });
});
