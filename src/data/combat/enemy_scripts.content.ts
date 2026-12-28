/** Eight enemies with their own ways of fighting, and one boss in three phases. Every other enemy uses a plain pattern drawn from its element. */
import { content } from '../schemas';

const m = (move: string, weight: number) => ({ move, weight });

export default content('enemyScript', [
  { id: 'script_wolf', name: 'Wolf', desc: 'Darts in; bleeds you.', enemy: 'wolf', temperament: 'wild', moves: [m('e_blow', 3), m('e_lunge', 3), m('e_rake', 2)] },
  { id: 'script_bandit', name: 'Bandit', desc: 'Dirty tricks.', enemy: 'bandit', temperament: 'cunning', moves: [m('e_blow', 4), m('e_dust', 1), m('e_heavy', 2)] },
  { id: 'script_skeleton', name: 'Skeleton', desc: 'Slow and tireless.', enemy: 'skeleton', temperament: 'disciplined', moves: [m('e_blow', 3), m('e_guard', 1), m('e_heavy', 2)], immune: ['poisoned', 'bleeding', 'death'] },
  { id: 'script_ghoul', name: 'Grave ghoul', desc: 'Foul bites.', enemy: 'grave_ghoul', temperament: 'aggressive', moves: [m('e_blow', 2), m('e_venom', 3), m('e_lunge', 2)], immune: ['poisoned'], absorb: ['death'] },
  { id: 'script_knight', name: 'Knight', desc: 'Guard and patience.', enemy: 'knight', temperament: 'careful', moves: [m('e_blow', 3), m('e_guard', 2), m('e_counter', 2), m('e_heavy', 2)] },
  { id: 'script_cultist', name: 'Cultist', desc: 'Hexes before the knife.', enemy: 'cultist', temperament: 'cunning', moves: [m('e_hex', 2), m('e_bolt', 3), m('e_blow', 2)] },
  { id: 'script_troll', name: 'Troll', desc: 'Heals unless burned.', enemy: 'troll', temperament: 'aggressive', moves: [m('e_blow', 3), m('e_heavy', 3), m('e_knit', 2)] },
  { id: 'script_duelist', name: 'Duelist', desc: 'Waits for your reach.', enemy: 'duelist', temperament: 'disciplined', moves: [m('e_lunge', 3), m('e_counter', 3), m('e_blow', 2), m('e_rake', 2)] },
  { id: 'script_barrow_king', name: 'Barrow King', desc: 'Three faces of a buried king.', enemy: 'barrow_king', temperament: 'disciplined', endurance: 1.5, absorb: ['ice'], immune: ['poisoned'],
    moves: [m('e_blow', 3), m('e_guard', 2), m('e_heavy', 2)],
    phases: [
      { below: 0.66, say: 'The king rises from his chair, and the cold rises with him.', moves: [m('e_blow', 2), m('e_frost', 3), m('e_heavy', 2), m('e_hex', 1)] },
      { below: 0.33, say: 'The crown blazes white. He will not be patient any longer.', moves: [m('e_crown', 3), m('e_lunge', 2), m('e_heavy', 2)] },
    ] },
]);
