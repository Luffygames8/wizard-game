/** The classic resolver, pinned before command combat was added (S19): old lives must keep these exact outcomes. */
import { describe, expect, it } from 'vitest';
import { all, applyEffects, newCtx, newRun, serialize, type RunState } from '../../core';
import { hash } from '../../core/rng';
import { ensureBoot, metaFor } from '../../sim/sim';
import { csys } from './resolve';

ensureBoot();
const RACES = ['human', 'elf', 'dwarf', 'orc'];
function life(i: number): RunState {
  const s = newRun({ seed: 9000 + i, race: RACES[i % 4], mode: 'random' }, metaFor('all'));
  s.hero.ageSeasons = 100;
  return s;
}
describe('classic combat, unchanged', () => {
  it('gives the same results for the same lives and enemies', () => {
    const enemies = all('enemy').filter(e => e.roaming !== false).map(e => e.id).sort().filter((_, i) => i % 4 === 0);
    const out = Array.from({ length: 24 }, (_, i) => {
      const s = life(i); const rows: string[] = [];
      for (let k = 0; k < 4 && s.status === 'active'; k++) {
        const enemy = enemies[(i * 4 + k) % enemies.length];
        applyEffects(s, [{ op: 'combat', enemy, deadly: k === 3 }], newCtx({ source: 'golden' }));
        const l = csys(s).last!;
        rows.push(`${enemy}:${l.outcome}:${l.rounds}:${l.healthAfter}:${s.rng}:${hash(l.log.join('|'))}`);
      }
      return rows.join(' ');
    });
    expect(out).toMatchSnapshot();
  });
  it('saves with no command-combat trace', () => {
    const s = life(1); applyEffects(s, [{ op: 'combat', enemy: all('enemy')[0].id }], newCtx({ source: 'golden' }));
    expect(serialize(s, 1)).not.toContain('combat:command');
  });
});
