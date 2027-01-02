/**
 * Who is lodging at the Millbrook inn (systems/outings/inn.ts). One at a time, by the evening, a season each. Each has something on their mind and a
 * few ways to answer it, one of them only for a hero with that gift. Later they pass through again and the answer has had its consequence.
 * Nobody is missed for good: someone not yet spoken with comes round again.
 */
export type Gift = { practice?: [string, number]; gold?: number; potion?: number; silverleaf?: number; pearl?: boolean };
export interface InnWay extends Gift { id: string; say: string; reply: string; talent?: 'arcane' | 'arms' | 'beast'; back: string; gift: Gift }
export interface Guest { key: string; name: string; age: number; title: string; text: string; ways: readonly InnWay[] }

export const GUESTS: readonly Guest[] = [
  { key: 'tinker', name: 'Perrin the tinker', age: 52, title: 'A kettle that sings wrong', text: '“Thirty years I have mended kettles,” says the tinker, “and this one whistles a fourth too low. It is keeping me up.”',
    ways: [
      { id: 'hammer', say: 'Help hammer the spout true', reply: 'Twenty careful taps. On the twenty-first it sings like a lark, and he swears at it with real love.', practice: ['smithing', 20], back: '“Sold that kettle to a choirmaster,” he says, and counts coins onto the table. “Half was your ear.”', gift: { gold: 25 } },
      { id: 'listen', say: 'Listen to the whistle with your whole sense', talent: 'arcane', reply: 'There is a hair of old charm in the copper. You ease it out and the note jumps to where it should be.', practice: ['magic', 25], back: '“That charm you lifted,” he says, “I bottled it.” He gives you something that glows faintly in the pocket.', gift: { potion: 2 } },
      { id: 'drink', say: 'Buy him a drink and let him complain', reply: 'He complains beautifully for an hour. Somewhere in it he tells you which roads have gone bad and which have not.', practice: ['exploration', 15], back: '“I remember who listens,” he says, and gives you a little roll of road notes in very small writing.', gift: { practice: ['exploration', 20] } },
    ] },
  { key: 'duelist', name: 'Imre Vasko', age: 27, title: 'Not a very good fencer', text: 'A young woman is practising lunges between the tables, badly. “I have a match in the capital,” she says. “I have not won one yet. Anyone?”',
    ways: [
      { id: 'spar', say: 'Spar with her in the yard', talent: 'arms', reply: 'She drops her shoulder every third time. By closing she does not, and neither of you can feel your arms.', practice: ['martial', 25], back: '“I won one,” she says, and then, because she is honest, “I lost five. But I won one.” She puts the prize on the table.', gift: { gold: 30 } },
      { id: 'watch', say: 'Watch and tell her what you see', reply: 'You say she looks at her own sword. She looks offended, then thoughtful, then at you.', practice: ['research', 18], back: '“Stop looking at your own sword,” she says, and grins. “I charge people for that now.”', gift: { gold: 18 } },
      { id: 'quit', say: 'Ask whether she enjoys it', reply: 'Long silence. “The footwork,” she says. “I like the footwork very much.”', practice: ['exploration', 12], back: 'She is teaching dancing three towns over, and has sent a present with the news: “Because you asked.”', gift: { silverleaf: 2 } },
    ] },
  { key: 'drover', name: 'Old Fitch the drover', age: 64, title: 'One ox will not go', text: '“Thirty oxen,” says the drover. “Twenty-nine walk. One stands in your ford looking at nothing and will not be told.”',
    ways: [
      { id: 'calm', say: 'Go and stand with the ox', talent: 'beast', reply: 'You wait, and do not ask for anything. After the better part of an hour she sighs and walks out on her own.', practice: ['bond', 25], back: '“She calved,” says the drover, as if this were your doing. “You are owed milk money.”', gift: { gold: 30 } },
      { id: 'stones', say: 'Look for what she is looking at', reply: 'Under the water, a ring of old iron catches the light. Out it comes, and in she goes.', practice: ['exploration', 20], back: 'The ring was a mooring pin from a ferry nobody remembers. The drover had it valued and brought you your half.', gift: { gold: 20, practice: ['research', 10] } },
      { id: 'push', say: 'Put your shoulder to her with the others', reply: 'Four of you, one ox. The ox wins, then changes her mind when you all give up.', practice: ['martial', 15], back: '“Still talking about that shove,” he says, and buys you supper and slips a bottle under the plate.', gift: { potion: 1 } },
    ] },
  { key: 'scribe', name: 'Sister Anwen', age: 45, title: 'A recipe with a hole in it', text: 'She has spread a water-stained page under the lamp. “A cure for the winter cough,” she says, “except where it matters, which is a blot.”',
    ways: [
      { id: 'herbs', say: 'Work it out from the other herbs', reply: 'Yarrow will not do, sage might. You try it on a spoon and both agree it is horrible, which is a good sign.', practice: ['alchemy', 22], back: '“It worked,” she says. “Horribly. Forty people.” She has brought the first clean bottles.', gift: { potion: 3 } },
      { id: 'books', say: 'Compare the hand with other pages', reply: 'The same writer drops the same letter everywhere. That puts one word back where there was a blot.', practice: ['research', 22], back: 'Your reading is in a printed book now, in very small type, with your name spelled nearly right.', gift: { practice: ['research', 20] } },
      { id: 'ask', say: 'Send her to Millbrook’s gardener', reply: '“Of course,” she says, “someone who grows things.” She leaves the inn at a trot.', practice: ['exploration', 10], back: '“Your gardener,” she says, “had the word in her grandmother’s mouth all along.” She leaves you a thank-you in leaves.', gift: { silverleaf: 3 } },
    ] },
  { key: 'minstrel', name: 'Lark Penny', age: 23, title: 'A song with no ending', text: 'The minstrel has three verses about a bridge and nothing after them. “Endings,” they say, into their cup. “Have you any?”',
    ways: [
      { id: 'happy', say: '“They build it again”', reply: 'A chord, a pause, then the whole room is singing the fourth verse without being asked.', practice: ['exploration', 12], back: '“Every inn from here to the coast,” says Lark, and empties a hat of small coins in front of you.', gift: { gold: 22 } },
      { id: 'sad', say: '“Nobody comes back to it”', reply: 'Lark goes very quiet, writes for an hour and does not sing it to anyone here.', practice: ['research', 14], back: 'The song is the one people ask for now, and they cry at it. Lark says that is yours as much as theirs.', gift: { practice: ['research', 18] } },
      { id: 'fire', say: 'Light the room for the performance', talent: 'arcane', reply: 'You give the lamps a slow blue pulse on the downbeat. Lark nearly forgets to sing.', practice: ['magic', 20], back: '“I have a show with lamps now,” says Lark, “and you are the reason the manager is rich.” Your share is generous.', gift: { gold: 35 } },
    ] },
  { key: 'hunter', name: 'Corin of the north', age: 38, title: 'Tracks that go backwards', text: '“Something walks my traplines backwards,” says the hunter. “Toes where heels ought to be. I have not slept since.”',
    ways: [
      { id: 'look', say: 'Go and read the ground together', reply: 'A fox in a dead fox’s skin, shoes and all, stuffed with straw: someone’s joke. Corin laughs for a very long time.', practice: ['exploration', 22], back: 'He found the joker. It was his own brother. The brother has paid, and you get a share of the fine.', gift: { gold: 20 } },
      { id: 'beast', say: 'Wait up and listen for it', talent: 'beast', reply: 'Near dawn, a lame badger with its feet turned. You splint it, and it bites you both.', practice: ['bond', 25], back: '“She follows me round now,” says Corin, and the badger, who remembers you, does not bite.', gift: { silverleaf: 2, practice: ['bond', 15] } },
      { id: 'sword', say: 'Stand guard with him through the night', talent: 'arms', reply: 'Nothing comes but cold. Somewhere towards morning he sleeps at last, and you let him.', practice: ['martial', 20], back: '“First full night in a year,” he says, and leaves you his spare whetstone money.', gift: { gold: 28 } },
    ] },
  { key: 'diver', name: 'Mott the net-maker', age: 41, title: 'Something at the bottom', text: '“My ring,” says the net-maker, “or rather my mother’s, is at the bottom of your millrace. I can swim. I cannot dive.”',
    ways: [
      { id: 'dive', say: 'Dive for it', reply: 'Third time down, your fingers close on something round. Then something else round. The first is a ring.', practice: ['exploration', 20], back: '“The other round thing,” Mott says, grinning, “was a river pearl. I could not sell it in good conscience.”', gift: { pearl: true } },
      { id: 'net', say: 'Rig a net on a long pole', reply: 'Four passes, three boots and a ring. The miller asks whether anyone wants the boots.', practice: ['smithing', 18], back: 'Mott has made a second such pole and sells them by the dozen. Your percentage arrives in a sock.', gift: { gold: 25 } },
      { id: 'cost', say: 'Ask what the ring meant', reply: 'It takes the rest of the evening. The ring is still at the bottom, and Mott says that is rather a good place for it.', practice: ['research', 12], back: '“I left it there,” says Mott. “I visit.” You are given something from the other side of the family instead.', gift: { potion: 2 } },
    ] },
  { key: 'widower', name: 'Dom Ashworth', age: 58, title: 'Cooking for one', text: 'A large man sits with a bowl he has not touched. “She always did the salt,” he says. “I have been guessing for a year.”',
    ways: [
      { id: 'cook', say: 'Cook it with him in the kitchen', reply: 'Too much, then too little, then right. He writes the number on the inside of the cupboard door.', practice: ['alchemy', 18], back: '“I cook for the whole lane now,” he says. “They complain about the salt, and I love them for it.” He has brought you a pot of it.', gift: { potion: 2, gold: 10 } },
      { id: 'sit', say: 'Sit with him and say nothing', reply: 'Two bowls, both eaten in the end. At the door he says, “Tomorrow, then,” and you say nothing to that either.', practice: ['exploration', 8], back: 'He shakes your hand with both of his and cannot say it, and puts something in your palm.', gift: { gold: 22 } },
      { id: 'dog', say: 'Ask if he has thought of a dog', reply: '“A dog,” he says, as though it were a large idea. The next day there is a dog.', practice: ['bond', 15], back: 'The dog is enormous and undisciplined and has a room of its own. Dom calls you its godparent and insists on the fee.', gift: { gold: 18, practice: ['bond', 10] } },
    ] },
];
