import { setup, run } from '../../core/__tests__/fixture';
import { registerContent, openTrack, type RunState } from '../../core';
import { install } from './index';

/** Standard world for social tests: fixture + social install + a city, a faction and two named NPCs. */
export function world() {
  setup();
  install();
  registerContent('faction', [{ id: 'order', name: 'The Order', desc: 'd' }]);
  registerContent('region', [{ id: 'gold_coast', name: 'Gold Coast', desc: 'd', realm: 'surface', wealth: 5, factions: ['order'] }]);
  registerContent('location', [
    { id: 'capital', name: 'Capital', desc: 'd', region: 'gold_coast', kind: 'city', tier: 5, connections: {}, services: ['court', 'market'], danger: 0 },
  ]);
  registerContent('npc', [
    { id: 'sir_bram', name: 'Sir Bram', desc: 'A knight.', race: 'human', role: 'knight', location: 'town', faction: 'order', values: ['honor'], personality: ['loyal', 'proud'], skills: { martial: 6 }, startRel: 10 },
    { id: 'mira', name: 'Mira', desc: 'A scholar.', race: 'human', role: 'scholar', location: 'town', values: ['prestige', '-infamy'], personality: ['curious', 'kind'], skills: { 'school:fire': 5 } },
  ]);
}
export function mk(seed = 42): RunState {
  const s = run({ seed });
  s.location = 'town';
  s.flags.calamity_averted = true; // keep the fixture calamity from ending long tests
  return s;
}
export function setRel(s: RunState, id: string, value: number, loyalty = 50) {
  s.relations[id] = { value, loyalty, lastTurn: s.clock.turn, tags: ['met'] };
}
export function expert(s: RunState, key = 'martial', rank = 5) { openTrack(s, key, 'arcane', { rank }); }
