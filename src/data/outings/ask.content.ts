/** The town asks the hero to teach (systems/outings/pupil.ts). */
import { content } from '../schemas';
import type { Effect } from '../schemas';

export default content('event', [{
  id: 'ou_pupil_take', title: 'The one who has been watching', decks: ['outing:scene'], kind: 'npc' as const,
  text: 'The Reeve nods toward the door, which has a child behind it. “This one has followed you round two parishes of errands and thinks nobody noticed. Will you teach them? They sleep at home. I have asked.”',
  choices: [
    { text: 'Take them on', outcomes: [{ text: 'The child comes out from behind the door as if by coincidence.', effects: [{ op: 'apprentice' } as unknown as Effect] }] },
    { text: 'Not yet', outcomes: [{ text: '“They can wait. They are good at it.”', effects: [] }] },
  ],
}]);
