import { describe, it, expect } from 'vitest';
import { replyMemory, soleAnswer } from './seenReplies';

const store = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) }; };

describe('replies already read', () => {
  it('a first reading has its page; the same reply to the same scene later passes, also after a reload', () => {
    const s = store(); const a = replyMemory(s); const r = { text: '"Good."', notes: [] };
    expect(a.passes('m_teach_wait', r)).toBe(false);
    expect(a.passes('m_teach_wait', r)).toBe(true);
    expect(a.passes('other_scene', r)).toBe(false);
    expect(replyMemory(s).passes('m_teach_wait', r)).toBe(true);
  });
  it('anything with a change to report or a success or failure always has its page', () => {
    const a = replyMemory(store());
    for (const r of [{ text: 'x', notes: ['+1 gold'] }, { text: 'y', notes: [], tier: 'success' }]) { expect(a.passes('e', r)).toBe(false); expect(a.passes('e', r)).toBe(false); }
  });
});

describe('a scene that asks nothing', () => {
  const one = { index: 0, text: 'Look together', enabled: true };
  it('has a sole answer only with one takeable choice, no price and no check', () => {
    expect(soleAnswer([one], 'The box.')).toEqual({ index: 0, key: 'The box.|Look together' });
    expect(soleAnswer([one, { ...one, index: 1 }], 'x')).toBeNull();
    expect(soleAnswer([{ ...one, enabled: false }], 'x')).toBeNull();
    expect(soleAnswer([{ ...one, cost: [{}] }], 'x')).toBeNull();
    expect(soleAnswer([{ ...one, odds: {} }], 'x')).toBeNull();
    expect(soleAnswer([], 'x')).toBeNull();
  });
  it('is only known once it has been answered by hand, in the same words', () => {
    const a = replyMemory(store());
    expect(a.has('e', 'k')).toBe(false); expect(a.has('e', 'k')).toBe(false);
    a.passes('e', { text: 'k', notes: [] });
    expect(a.has('e', 'k')).toBe(true); expect(a.has('e', 'other words')).toBe(false);
  });
});
