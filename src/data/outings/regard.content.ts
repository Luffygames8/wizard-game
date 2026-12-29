/** Millbrook remembers (src/systems/outings/regard.ts): a word from each person, and the town's. */
import { content } from '../schemas';
import type { Effect } from '../schemas';

type Choice = [say: string, reply: string, step?: string];
const out = (step: string): Effect => ({ op: 'outing', step } as unknown as Effect);
const scene = (id: string, title: string, text: string, choices: Choice[]) => ({
  id, title, text, decks: ['outing:scene'], kind: 'npc' as const,
  choices: choices.map(([say, reply, step]) => ({ text: say, outcomes: [{ text: reply, effects: step ? [out(step)] : [] }] })),
});
const own = (calling: string, line: string) => scene(`ou_own_${calling}`, 'One of the town’s own',
  `Hollis has gathered them on the square: Odo, Wren, Bramble, a few others pretending to pass. "This town keeps a short list," she says. "People we would get out of bed for." ${line} "You are on it."`,
  [['Take the token', 'It is warm from her pocket. Wren claps once, annoyed with herself for doing it.', 'regard.own']]);

export default content('event', [
  scene('ou_regard_odo', 'A friend’s price', 'Odo makes sure nobody is close. "I have been weighing you," he says. "Carried true, every time. From now on you pay what I would charge my sister. Do not tell my sister."', [['Shake on it', 'He marks your name in the margin of the ledger.', 'regard.odo']]),
  scene('ou_regard_henna', 'Henna’s offer', '"Carter came through," says Odo. "Henna. Says somebody put her wheel back and left the cart square on the verge. She will take your goods with hers, any time, and get you town prices further off."', [['Tell him to say yes', '"Already did. I know you."', 'regard.henna']]),
  scene('ou_regard_hollis', 'On the town', 'Hollis does not look up from the roll. "The inn holds one bed for people working on the town’s business. I have decided you are one. No charge. Do not make me regret a line item."', [['Thank her', '"Wipe your boots."', 'regard.hollis']]),
  scene('ou_regard_wren', 'A draught set by', '"You bring back what you are sent for," Wren says, as if it were rare. "So. One bottle a season has your name on. Come and get it. I do not deliver."', [['"I will come"', '"You will."', 'regard.wren']]),
  scene('ou_regard_bramble', 'The goats', 'Bramble talks to the nearest goat rather than to you. "She says you can come in with us. Mind the gate. Mornings, evenings, whenever. Once a season I will actually need you."', [['Say you will', 'The goat eats your sleeve to seal it.', 'regard.bramble']]),
  scene('ou_draught', 'This season’s bottle', 'The bottle is already on the sill with your name scratched in the wax.', [['Take it', '"Bring the bottle back," says Wren, who never asks for it.', 'draught']]),
  scene('ou_goats', 'With the goats', 'Feet to trim, one escape to undo, and a long quiet spell while a nervous one decides about you.', [['Stay until she does', 'She does. Bramble pretends not to be pleased.', 'goats']]),
  own('none', '"Not for what you call yourself. For what you have done."'),
  own('wizard', '"Even with the sparks."'),
  own('alchemist', '"Even with the smells."'),
  own('beast_tamer', '"Even with what follows you home."'),
  own('swordsman', '"And I sleep better for knowing who has a sword."'),
  own('blacksmith', '"And half the hinges in town are yours."'),
]);
