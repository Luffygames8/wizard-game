/** The mill race (src/systems/outings/otter.ts). */
import { content } from '../schemas';
import type { Effect } from '../schemas';

type Choice = [say: string, reply: string, step?: string];
const out = (step: string): Effect => ({ op: 'outing', step } as unknown as Effect);
const scene = (id: string, title: string, text: string, choices: Choice[], kind: 'npc' | 'mystery') => ({
  id, title, text, decks: ['outing:scene'], kind,
  choices: choices.map(([say, reply, step]) => ({ text: say, outcomes: [{ text: reply, effects: step ? [out(step)] : [] }] })),
});

export default content('event', [
  scene('ou_otter_wren_spring', 'At the water', '"Shh. She is teaching them to fish. They are learning to splash."', [['Watch with her a while', 'Neither of you says anything, which seems to be the right thing.']], 'npc'),
  scene('ou_otter_wren_summer', 'At the water', '"Too hot to hunt. They float on their backs and I write that down as though it were science."', [['Watch with her a while', 'Neither of you says anything, which seems to be the right thing.']], 'npc'),
  scene('ou_otter_wren_autumn', 'At the water', '"The young ones are nearly her size and still steal from her. I had a brother like that."', [['Watch with her a while', 'Neither of you says anything, which seems to be the right thing.']], 'npc'),
  scene('ou_otter_wren_winter', 'At the water', '"They have made a slide in the frost. I have been here an hour. My feet have gone and I am not leaving."', [['Watch with her a while', 'Neither of you says anything, which seems to be the right thing.']], 'npc'),
  scene('ou_otter_ask', 'Something in the race', '"Thump. All night, thump. Either my wheel is dying or something lives in the race, and I am too wide for the gap behind the wall. You are not."',
    [['I will look', '"Mill wall. Do not fall in. I would have to explain it."', 'otter.look'], ['Not now', '"It is not going anywhere. That is the trouble."']], 'npc'),
  scene('ou_otter_find', 'Behind the grille', 'A broad wet head looks up at you from a tangle of sacking and sticks. Under her, three blind kits. The thumping is her tail against the sluice board. If the sluice is opened for the milling, the nest floods.',
    [['Build them a holt against the pool wall', 'It takes the afternoon, a stack of flood timber and one of Odo\'s good sacks, which he has not yet noticed. She inspects it for a long while, and moves in.', 'otter.holt'],
     ['Carry them over to the willow bank', 'Wren holds the basket and does not speak once, which for Wren is high praise. The mother follows you across, scolding.', 'otter.move'],
     ['Tell Odo, and let him clear the race', 'Odo bangs a pan until she takes them off downstream in the open, one at a time. He pays you, and does not look at the water while he does it.', 'otter.flush']], 'mystery'),
  scene('ou_otter_after_holt', 'The pool wall', 'Three otters, no longer blind, are taking turns to fall off your holt. One swims up and leaves a freshwater mussel at your feet, then looks as if it wants it back.',
    [['Take the mussel', 'There is a small grey pearl in it. Odo, watching from the loft, says the rats have not been near his flour since.', 'otter.after']], 'mystery'),
  scene('ou_otter_after_move', 'Under the willow', 'The young ones have made a mud slide down the bank. Wren is sitting beside it with a notebook. "Sit. The smallest one is about to lose its nerve."',
    [['Sit with her', 'It does, twice. Wren tells you more about river plants in an hour than she has told the Reeve in ten years.', 'otter.after']], 'mystery'),
  scene('ou_otter_after_flush', 'Since they went', '"Rats," says Odo, before you can ask. "In the flour. Turns out something was eating them." He does not quite look at you. "I have had a thought about a box by the pool wall. For if she came back."',
    [['Help him build it', 'It is a bad box. You make it better. He leaves it open towards the water.', 'otter.after.help'], ['Leave him to it', '"Suit yourself," he says, and picks up the hammer.', 'otter.after']], 'npc'),
]);
