/** What enemies do. Charges always show a cue; nothing else is announced. */
import { content } from '../schemas';

const foe = (id: string, name: string, more: Record<string, unknown> = {}) =>
  ({ id, name, desc: name, discipline: 'enemy' as const, delivery: 'contact' as const, scaling: 'physical' as const, power: 0, ...more });

export default content('ability', [
  foe('e_blow', 'a blow'),
  foe('e_heavy', 'a great blow', { power: 12, poise: 3, accuracy: 90, charge: { interrupt: 'poise', cue: 'draws back for a great blow.' } }),
  foe('e_lunge', 'a sudden lunge', { power: 2, priority: 1, accuracy: 85 }),
  foe('e_rake', 'a raking cut', { power: 3, effects: [{ t: 'status', id: 'bleeding', turns: 2, chance: 0.5 }] }),
  foe('e_venom', 'a foul bite', { power: 2, effects: [{ t: 'status', id: 'poisoned', turns: 3, chance: 0.6 }] }),
  foe('e_guard', 'a braced guard', { delivery: 'self', scaling: 'none', priority: 3, effects: [{ t: 'shield', factor: 0 }, { t: 'status', id: 'braced', turns: 2, on: 'self' }] }),
  foe('e_rally', 'a war cry', { delivery: 'self', scaling: 'none', effects: [{ t: 'status', id: 'quickened', turns: 3, on: 'self' }] }),
  foe('e_counter', 'a waiting stance', { delivery: 'self', scaling: 'none', priority: 1, effects: [{ t: 'counter', reduce: 0.5, factor: 0.8 }] }),
  foe('e_hex', 'a muttered hex', { delivery: 'projectile', scaling: 'magical', element: 'shadow', power: 3, effects: [{ t: 'status', id: 'weakened', turns: 2 }] }),
  foe('e_bolt', 'a dark bolt', { delivery: 'projectile', scaling: 'magical', element: 'shadow', power: 8, accuracy: 90 }),
  foe('e_dust', 'a handful of grit', { delivery: 'projectile', power: 0, accuracy: 75, effects: [{ t: 'status', id: 'blinded', turns: 2 }] }),
  foe('e_frost', 'a freezing breath', { delivery: 'area', scaling: 'magical', element: 'ice', power: 6, effects: [{ t: 'status', id: 'chilled', turns: 2 }] }),
  foe('e_flame', 'a gout of flame', { delivery: 'area', scaling: 'magical', element: 'fire', power: 6, effects: [{ t: 'status', id: 'burning', turns: 2 }] }),
  foe('e_knit', 'its flesh knitting', { delivery: 'self', scaling: 'magical', power: 6, effects: [{ t: 'heal', factor: 1 }] }),
  foe('e_crown', 'the barrow crown’s winter', { delivery: 'area', scaling: 'magical', element: 'ice', power: 18, poise: 3, charge: { interrupt: 'contact', cue: 'raises the barrow crown; frost crawls across the floor.' }, effects: [{ t: 'status', id: 'chilled', turns: 2 }] }),
]);
