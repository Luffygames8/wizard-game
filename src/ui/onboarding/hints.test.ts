import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { boot } from '../../core/boot';
import { applyEffects, newRun, serialize, type RunState } from '../../core';
import { newOpeningRun } from '../../systems/awakening';
import { sanitizeSettings } from '../settings';
import { HINTS, nextHint } from './hints';

boot();
const read = (s: RunState) => { const seen: string[] = []; for (;;) { const h = nextHint(s, seen); if (!h) return seen; seen.push(h.id); } };

describe('onboarding', () => {
  it('speaks to a new child of walking and time, once each, and changes nothing', () => {
    const s = newOpeningRun({ seed: 1 }); const before = serialize(s, 1);
    expect(read(s)).toEqual(['tonight', 'move', 'time']);
    expect(serialize(s, 1)).toBe(before);
  });
  it('says nothing to an ordinary life', () => { expect(read(newRun({ mode: 'custom', seed: 1, startAge: 30, class: 'wizard', race: 'human' }))).toEqual([]); });
  it('points at gear that is carried and not worn', () => {
    const s = newOpeningRun({ seed: 1 }); s.hero.ageSeasons = 64; s.queue = []; delete s.pending;
    expect(read(s)).not.toContain('gear');
    applyEffects(s, [{ op: 'weapon', id: 'apprentice_wand' }] as never);
    expect(read(s)).toContain('gear');
  });
  it('turns to grown matters at sixteen', () => {
    const s = newOpeningRun({ seed: 1 }); s.hero.ageSeasons = 64; s.flags['grown:marked'] = 1;
    expect(read(s)).toContain('grown'); expect(read(s)).not.toContain('move');
  });
  it('never reads what a life has not been told', () => {
    expect(readFileSync(new URL('./hints.ts', import.meta.url), 'utf8')).not.toMatch(/\.talent\b|talentKnown|masteryOf|bloom/i);
    expect(HINTS.map(h => h.text).join(' ')).not.toMatch(/talent|prodig|gifted|bloom/i);
  });
  it('keeps what was read on the device, not in the save', () => {
    expect(sanitizeSettings({ seenHints: ['move', 3], hints: false })).toMatchObject({ seenHints: ['move'], hints: false });
    expect(sanitizeSettings(null)).toMatchObject({ seenHints: [], hints: true });
  });
});
