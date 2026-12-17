import { describe, it, expect } from 'vitest';
import { simulate, ensureBoot } from './sim';
import { getBot } from './bots';
import { summarize, wilson } from './metrics';

describe('balance simulator', () => {
  ensureBoot();
  it('random bot runs are deterministic per seed and never crash', () => {
    const a = simulate({ bot: getBot('random'), seeds: [1, 2], maxSteps: 400 });
    const b = simulate({ bot: getBot('random'), seeds: [1, 2], maxSteps: 400 });
    expect(a.map(r => r.kind)).not.toContain('crash');
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
  }, 60000);

  it('a sensible bot and the gambler play without crashing and produce summaries', () => {
    const recs = [
      ...simulate({ bot: getBot('sensible_wizard'), seeds: [3], maxSteps: 300 }),
      ...simulate({ bot: getBot('gambler'), seeds: [4], maxSteps: 300 }),
    ];
    for (const r of recs) { expect(r.kind).not.toBe('crash'); expect(r.steps).toBeGreaterThan(0); expect(r.ageEnd).toBeGreaterThanOrEqual(r.ageStart); }
    const s = summarize(recs);
    expect(s.n).toBe(2);
  }, 120000);

  it('wilson interval brackets the point estimate', () => {
    const [lo, hi] = wilson(30, 100);
    expect(lo).toBeLessThan(0.3); expect(hi).toBeGreaterThan(0.3);
  });
});
