/** S18: the opening is the ordinary New Life: every creation choice, at ten. */
import { describe, expect, it } from 'vitest';
import { boot } from '../../core/boot';
import { newMeta } from '../../core/meta';
import { serialize, deserialize } from '../../core/save';
import { actionView } from '../../core/actions';
import { all, find } from '../../core';
import { releaseKit } from '../../core/opening';
import type { RunState } from '../../core/state';
import { newOpeningRun } from './opening';

boot();
/** every unlock bought, so that nothing is refused for being locked */
const meta = () => { const m = newMeta(); m.unlocks = all('metaUnlock').map(u => u.id); return m; };
const hasRoad = (s: RunState) => Object.keys(find('location', s.location)!.connections ?? {}).some(to => s.discovered.includes(to));
const things = (s: RunState) => JSON.stringify([s.gold, s.debt.amount, s.sys.inventory, s.sys.smithing, s.meters]);

describe('a new life', () => {
  it('can be any race and any household, starts at ten, and knows the road out of the village', () => {
    for (const r of all('race')) for (const f of all('family')) {
      const s = newOpeningRun({ seed: 7, race: r.id, family: f.id }, meta());
      expect(s.hero.race).toBe(r.id); expect(s.hero.family).toBe(f.id); expect(s.hero.class).toBe('');
      expect(Math.floor(s.hero.ageSeasons / 4)).toBe(10);
      expect(hasRoad(s), `${r.id}/${f.id}`).toBe(true);
    }
  });
  it('keeps possessions and debts from a background or flaw until coming of age, and hands them over once', () => {
    for (const b of all('background')) {
      const s = newOpeningRun({ seed: 11, ...(b.kind === 'preset' ? { mode: 'preset' as const, preset: b.id } : { background: b.id, flaw: 'indebted' }) }, meta());
      expect(s.debt.amount, b.id).toBe(0);
      const later = (b.startEffects ?? []).filter(e => !['attr', 'res', 'resMax'].includes(e.op));
      const held = (s.sys.openingKit ?? []) as unknown[];
      expect(held.length, b.id).toBe(later.length + (b.kind === 'preset' ? 0 : 1));
      if (!held.length) continue;
      const back = deserialize(serialize(s, 1));
      releaseKit(back); const after = things(back);
      expect(back.sys.openingKit).toBeUndefined();
      releaseKit(back); expect(things(back), b.id).toBe(after);
    }
  });
  it('is the same life as before when nothing is chosen', () => {
    const a = newOpeningRun({ seed: 42 }), b = newOpeningRun({ seed: 42, mode: 'custom', race: 'human' });
    expect([a.hero, a.gold, a.rng, a.location]).toEqual([b.hero, b.gold, b.rng, b.location]);
    expect(a.sys.openingKit).toBeUndefined();
  });
  it('draws a different household for different lives when no seed is given', () => {
    const seen = new Set(Array.from({ length: 30 }, () => newOpeningRun({}).hero.family));
    expect(seen.size).toBeGreaterThan(1);
  });
  it('lets a fully random life choose everything by fate', () => {
    const s = newOpeningRun({ mode: 'random', seed: 5 }, meta());
    expect(s.mode).toBe('random'); expect(Math.floor(s.hero.ageSeasons / 4)).toBe(10);
  });
  it('can walk out to a neighbouring place once grown, whatever the race', () => {
    for (const r of all('race')) {
      const s = newOpeningRun({ seed: 3, race: r.id }, meta()); s.flags['grown:marked'] = true; s.hero.ageSeasons = 16 * 4;
      const to = Object.keys(find('location', s.location)!.connections).find(x => s.discovered.includes(x))!;
      expect(actionView(s, 'travel', { to }).why ?? '', r.id).not.toMatch(/know the way|undiscovered/i);
    }
  });
});
