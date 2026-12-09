import { content } from '../schemas';
import { fame, plain } from './kit';

/** Queued by every counter chain's final success (see kit.ts `victory`). Never drawn at random. */
export default content('event', [
  {
    id: 'calamity_epilogue', title: 'After the End of the World',
    text: 'It is over. Bells ring in cities that expected to burn, and strangers weep when they see your face. The realm will ask what you mean to do with the rest of your life.',
    decks: ['calamity:epilogue'], kind: 'calamity', rarity: 'legendary',
    choices: [
      plain('Let the songs be sung. Claim the victory as yours.', {
        text: 'The victory is yours, and nothing that comes after can take it away. Whether your story ends here or goes on is your choice.',
        effects: [{ op: 'win', path: 'stop_calamity', text: 'The Calamity is ended, and the realm lives because of you.' }],
      }),
      plain('Turn away from the feasts. There is more you want from this life.', {
        text: 'You slip out before the speeches. A hero who stops is a statue; you would rather keep walking. (You claim no victory for this: you may still win another way, or lose.)',
        effects: [fame(40), { op: 'meter', id: 'honor', amount: 5 }, { op: 'meter', id: 'prestige', amount: 30 }, { op: 'flag', id: 'calamity_hero', value: true }],
      }),
    ],
  },
]);
