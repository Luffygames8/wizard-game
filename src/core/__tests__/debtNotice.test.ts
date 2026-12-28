import { describe, expect, it } from 'vitest';
import { ackDebtNotice, applyEffects, debtNotice, doAction, newCtx, serialize, deserialize } from '..';
import { newOpeningRun } from '../../systems/awakening/opening';
import { ensureBoot, metaFor } from '../../sim/sim';

ensureBoot();
const life = () => { const s = newOpeningRun({ seed: 7, family: 'peasant' }, metaFor('all')); s.debt.amount = 120; return s; };

describe('a held debt is put in front of the player (S19 closeout)', () => {
  it('is told when it appears, and stays told after it is acknowledged, saved and loaded', () => {
    const s = life(); expect(debtNotice(s)).toBe('new');
    ackDebtNotice(s); expect(debtNotice(s)).toBeUndefined();
    expect(debtNotice(deserialize(serialize(s, 1)))).toBeUndefined();
  });
  it('is told again when creditors turn impatient', () => {
    const s = life(); ackDebtNotice(s); s.debt.overdue = 4;
    expect(debtNotice(s)).toBe('last'); ackDebtNotice(s); expect(debtNotice(s)).toBeUndefined();
  });
  it('tells a new debt afresh once the last is paid off', () => {
    const s = life(); ackDebtNotice(s); s.gold = 500; s.hero.ageSeasons = 100;
    expect(doAction(s, 'repay_debt').ok).toBe(true); expect(s.debt.amount).toBe(0);
    s.debt.amount = 50; expect(debtNotice(s)).toBe('new');
  });
  it('says nothing to a life under the old rules', () => {
    const s = life(); delete s.flags['opening:life']; expect(debtNotice(s)).toBeUndefined();
  });
});

describe('further warnings (audit)', () => {
  it('warns again each season from the fourth', () => {
    const s = life(); s.debt.overdue = 4; ackDebtNotice(s); expect(debtNotice(s)).toBeUndefined();
    s.debt.overdue = 5; expect(debtNotice(s)).toBe('last');
  });
  it('tells of new borrowing after an earlier debt was acknowledged', () => {
    const s = life(); ackDebtNotice(s);
    applyEffects(s, [{ op: 'debt', amount: 300 }], newCtx({ source: 'test' }));
    expect(debtNotice(s)).toBe('new');
  });
});
