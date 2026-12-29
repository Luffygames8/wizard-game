/** The east road (src/systems/outings/road.ts): milestones, a broken cart, the waystation and the lookout. */
import { content } from '../schemas';
import type { Effect } from '../schemas';

type Choice = [say: string, reply: string, step?: string];
const out = (step: string): Effect => ({ op: 'outing', step } as unknown as Effect);
const scene = (id: string, title: string, text: string, choices: Choice[]) => ({
  id, title, text, decks: ['outing:scene'], kind: 'mystery' as const,
  choices: choices.map(([say, reply, step]) => ({ text: say, outcomes: [{ text: reply, effects: step ? [out(step)] : [] }] })),
});
const left = (season: string, text: string, take: string, reply: string) => scene(`ou_left_${season}`, 'Left at the waystation', text, [[take, reply, 'road.gift']]);

export default content('event', [
  scene('ou_mile_one', 'The first stone', 'Scraping the moss away you find the figure VI, and under it, cut small: WHAT I COULD NOT CARRY.', [['Remember it', 'Six miles of something, or six days. There must be more.', 'road.mile.one']]),
  scene('ou_mile_two', 'The second stone', 'The leaning stone says V, and beneath: I LEFT WHERE TRAVELLERS SLEEP.', [['Remember it', 'A carter\'s hand, by the look of it: all straight strokes.', 'road.mile.two']]),
  scene('ou_mile_three', 'The third stone', 'You drag the hedge aside. IV, and: FOR WHOEVER WALKS AND DOES NOT ONLY ARRIVE.', [['Remember it', 'You say the three lines over together.', 'road.mile.three']]),
  scene('ou_cache', 'Where travellers sleep', 'Under the swept hearthstone there is a tarred box. Inside: a pair of boots, a few coins and a slip that says, in straight strokes, that they are yours now.', [['Take what was left', 'The boots are a better fit than they have any right to be.', 'road.cache']]),

  scene('ou_cart_broken', 'A cart down', 'The axle is whole, but the wheel has walked off its pin and the wedge that held it is gone. A flat hard stone would serve. A note on the shaft reads: GONE FOR HELP, HENNA.', [['Look for something to wedge it', 'The stream would have flat stones.', 'road.cart.start'], ['Leave it', 'Someone will come by.']]),
  scene('ou_cart_stone', 'A wedge', 'Among the ford stones is one as thin as a slate and hard as a bell.', [['Take it back to the cart', 'It is heavier than it looked.', 'road.cart.stone']]),
  scene('ou_cart_mend', 'On its wheel', 'With the cart propped on your knee the wheel slides home, and the stone goes in after it with three good knocks.', [['Stand it up', 'You leave it square on the verge. Carters remember that kind of thing.', 'road.cart.mend']]),
  scene('ou_cart_after', 'The mended cart', 'The cart is gone. Where it stood someone has set the wedge stone upright, like a very small milestone.', [['Touch your cap to it', 'A peddler\'s thanks: the waystation hearth has been swept again.', undefined]]),

  left('spring', 'A twist of paper sits on the hearth with seed in it, and a line: FOR THE MENDER. SOW OR EAT.', 'Take the twist', 'It smells of last summer.'),
  left('summer', 'A stoppered flask stands in the shade of the chimney, still cool.', 'Drink to Henna', 'Elderflower, and something sharper.'),
  left('autumn', 'A heap of windfall pears, wrapped one by one in dock leaves.', 'Take the best', 'You eat one on the spot and do not regret it.'),
  left('winter', 'A bundle of dry kindling, tied with red thread, so that the next walker need not look for any.', 'Lay a fire and use half', 'You leave the other half tied, for whoever comes.'),

  scene('ou_lookout', 'From the rise', 'From up here the road goes on over two hills and a third that is only weather. Behind you the whole of Millbrook fits under your hand.', [['Add a stone to the heap', 'It clicks into place among the others, each of them somebody.', 'road.view']]),
]);
