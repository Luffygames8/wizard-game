/** The partner a child spars with under an adult's eye. No habitat: it is never met by chance. */
import { content } from '../schemas';

export default content('enemy', [
  { id: 'spar_partner', name: 'Sparring partner', desc: 'An older child with a padded stick, and the smith watching from the door.', level: 1, element: 'none',
    stats: { hp: 18, atk: 6, def: 3, spd: 8 }, weak: [], resist: [], named: false, evil: false, habitats: [], behaviour: 'solitary', rarity: 1, roaming: false },
]);
