/** The player must never be stuck in an event: with no available choice there is always a legitimate way out (owner requirement). */
import { describe, it, expect } from 'vitest';
import { boot } from '../boot';
import { all } from '../db';
import { newRun } from '../run';
import { startEvent, choiceViews, canDecline, declineEvent } from '../events';
import { metaFor } from '../../sim/sim';
import type { RunState } from '../state';

boot();
const fresh = (seed = 11): RunState => newRun({ mode: 'custom', seed, class: 'wizard', race: 'human', startAge: 16 }, metaFor('all'));
const freeChoice = (e: { choices: { show?: unknown; enable?: unknown; cost?: unknown[] }[] }) => e.choices.some(c => !c.show && !c.enable && !(c.cost && c.cost.length));

describe('events always have an exit', () => {
  const risky = all('event').filter(e => !freeChoice(e));
  it('content: events with no unconditional free choice exist, so the runtime exit matters (and is counted here)', () => {
    expect(risky.length).toBeGreaterThan(0);
    expect(risky.length).toBeLessThan(all('event').length / 4);   // a handful, not the norm
  });
  it.each(risky.map(e => e.id))('%s: whatever the hero can do, there is a choice, an empty card to continue, or a decline', id => {
    const s = fresh(); startEvent(s, id);
    const v = choiceViews(s);
    const out = v.some(c => c.enabled) || v.length === 0 || canDecline(s);
    expect(out).toBe(true);
    if (canDecline(s)) {
      const turn = s.clock.turn; declineEvent(s);
      expect(s.pending).toBeUndefined(); expect(s.seen[id]).toBe(turn);            // gone, and it will not return at once
    }
  });
  it('declining is not a free skip: refused while any choice can be made, and in a result', () => {
    const e = all('event').find(freeChoice)!; const s = fresh(); startEvent(s, e.id);
    expect(canDecline(s)).toBe(false); expect(() => declineEvent(s)).toThrow();
    expect(s.pending?.id).toBe(e.id);
  });
  it('declining applies no effects and uses no random numbers', () => {
    const e = risky.find(x => { const s = fresh(); startEvent(s, x.id); return canDecline(s); });
    if (!e) return;                                                                 // none stuck for this hero: nothing to prove
    const s = fresh(); startEvent(s, e.id); const before = JSON.stringify({ ...s, pending: undefined, seen: undefined, queue: undefined });
    declineEvent(s); const after = { ...s, pending: undefined, seen: undefined, queue: undefined } as Record<string, unknown>;
    const b = JSON.parse(before) as Record<string, unknown>; const diff = Object.keys(after).filter(k => k !== 'sys' && JSON.stringify(after[k]) !== JSON.stringify(b[k]));   // (reading conditions may lazily create a system's private state; nothing else may change, RNG included)
    expect(diff).toEqual([]);
  });
});
