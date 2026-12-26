/** Test helper: somebody living where the hero stands, to do the asking. */
import type { RunState } from '../../core/state';
export function alive(s: RunState, id: string): string {
  s.npcs[id] = { id, name: 'Asker', race: 'human', role: 'trader', location: s.location, morality: 5, honor: 10, skills: {}, values: [], personality: [], likes: [],
    alive: true, generated: true, seed: 1, bornTurn: s.clock.turn - 160 };
  return id;
}
