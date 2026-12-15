/**
 * Integration smoke test: every system installed together, each core class plays a long seeded random life.
 * Catches cross-system crashes (missing ops, bad state shapes, hooks throwing) before content and UI exist.
 */
import { it, expect } from 'vitest';
import { boot } from '../boot';
import { all, registerContent, validateContent } from '../db';
import { newRun } from '../run';
import { listActions, doAction } from '../actions';
import { choiceViews, choose, closeEvent } from '../events';
import { rint, pick } from '../rng';
import { REG } from '../registry';

const issues = boot();
registerContent('race', [{ id: 'test_human', name: 'Human', desc: 'd', lifespan: 80, trait: { name: 'Adaptable', desc: 'd' } }], 'smoke');
registerContent('region', [{ id: 'smoke_vale', name: 'Vale', desc: 'd', realm: 'surface', wealth: 3 }], 'smoke');
registerContent('location', [
  { id: 'smoke_city', name: 'City', desc: 'd', region: 'smoke_vale', kind: 'city', tier: 2, connections: { smoke_woods: 1 }, services: ['market', 'arena', 'forge', 'court', 'inn', 'temple:sun'], danger: 1 },
  { id: 'smoke_woods', name: 'Woods', desc: 'd', region: 'smoke_vale', kind: 'wild', tier: 1, connections: { smoke_city: 1 }, danger: 2 },
], 'smoke');
registerContent('calamity', [{ id: 'smoke_blight', name: 'Blight', desc: 'd', doomMax: 160, perSeason: 1, counterChain: 'none', villainPath: 'x', stages: [{ at: 0, name: 'Start', text: 't' }] }], 'smoke');
registerContent('event', [{ id: 'smoke_ev', title: 'A stranger', text: 't', decks: ['any'], kind: 'npc', choices: [{ text: 'Nod', outcomes: [{ text: 'ok', effects: [{ op: 'gold', amount: 1 }] }] }] }], 'smoke');

it('shipped content validates with all systems installed', () => {
  expect(issues).toEqual([]);
  expect(validateContent()).toEqual([]);
  expect(REG.actions.size).toBeGreaterThan(40);
});

for (const cls of ['wizard', 'alchemist', 'beast_tamer', 'swordsman', 'blacksmith']) {
  it(`a ${cls} survives 300 random actions without engine errors`, () => {
    expect(all('class').some(c => c.id === cls)).toBe(true);
    for (const seed of [1, 2]) {
      const s = newRun({ startAge: 16, mode: 'custom', seed, class: cls, race: 'test_human' });
      for (let i = 0; i < 300 && s.status === 'active'; i++) {
        if (s.pending) {
          if (s.pending.result) closeEvent(s);
          else { const c = choiceViews(s).filter(v => v.enabled); if (c.length) choose(s, pick(s, c).index); else closeEvent(s); }
          continue;
        }
        const acts = listActions(s).filter(a => a.ok);
        if (!acts.length || rint(s, 1, 10) === 1) { doAction(s, 'end_season'); continue; }
        doAction(s, pick(s, acts).id); // params omitted: actions must reject gracefully, never throw
      }
      expect(s.clock.turn).toBeGreaterThan(0);
      JSON.parse(JSON.stringify(s)); // state stays plain JSON
    }
  });
}
