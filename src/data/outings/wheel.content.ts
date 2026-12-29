/** "The night the wheel ran backwards" (src/systems/outings/wheel.ts): one mystery, four ways in, two ends. */
import { content } from '../schemas';
import type { Cond, Effect } from '../schemas';

type Choice = { text: string; show?: Cond; outcomes: { text: string; effects: Effect[] }[] };
const out = (step: string): Effect => ({ op: 'outing', step } as unknown as Effect);
const path = (p: string): Cond => ({ outingPath: p } as unknown as Cond);
const scene = (id: string, title: string, text: string, choices: Choice[], kind: 'npc' | 'mystery') => ({ id, title, text, decks: ['outing:scene'], kind, choices });
const after = (end: string, title: string, text: string) => ({
  id: `sp_after_wheel_${end}`, title, text, decks: ['talk:hl_miller_odo'], kind: 'npc' as const, cooldown: 1,
  cond: { flagIs: { id: 'outing:wheel', value: end } },
  choices: [{ text: 'Stay a moment', outcomes: [{ text: 'You do. The wheel goes round the right way.', effects: [] }] }],
});

export default content('event', [
  scene('ou_wheel_start', 'Unslept', 'Odo has not shaved. "Two nights running the wheel went backwards. Against the river. I stood and watched it." He lowers his voice. "I am not telling Hollis until somebody has a better word than me."', [
    { text: 'Say you will look', outcomes: [{ text: '"After dark. It will not do it with the sun on it."', effects: [out('wheel.start')] }] },
    { text: 'Not now', outcomes: [{ text: '"It will keep. That is rather the trouble."', effects: [] }] },
  ], 'npc'),
  scene('ou_wheel_night', 'The wheel, backwards', 'The wheel slows, stops, and begins to turn the wrong way. In the black water of the race something long rolls over and lets go of a paddle. There is a ward-mark on the sill, scored almost away. How will you go after it?', [
    { text: 'Trace the ward-mark', show: path('arcane'), outcomes: [{ text: 'There is a twin to it on the stone by the west road.', effects: [out('wheel.path.arcane')] }] },
    { text: 'Stand watch and meet it', show: path('arms'), outcomes: [{ text: 'If it comes up once it will come up again, and the bridge is narrow.', effects: [out('wheel.path.arms')] }] },
    { text: 'Read it as an animal', show: path('beast'), outcomes: [{ text: 'It was not hunting. It was tired. The reeds will know where it lies up.', effects: [out('wheel.path.beast')] }] },
    { text: 'Ask what the town wrote down', show: path('town'), outcomes: [{ text: 'Somebody built that sill, and somebody wrote down the bill.', effects: [out('wheel.path.town')] }] },
  ], 'mystery'),
  scene('ou_wheel_arcane_1', 'The twin mark', 'Under the lichen the same mark is cut whole. It is a holding-ward, and it is meant to be renewed every seventh year. Nobody has for thirty.', [
    { text: 'Copy it exactly', outcomes: [{ text: 'The line of it runs on toward the orchard.', effects: [out('wheel.trail.1')] }] },
  ], 'mystery'),
  scene('ou_wheel_arcane_2', 'The ward-line', 'After dark the line shows faintly, stake to stake, under the orchard fence and down to the mill. Half of it is out.', [
    { text: 'Walk it to the end', outcomes: [{ text: 'You know now what the sill needs, and what it has been holding.', effects: [out('wheel.trail.2')] }] },
  ], 'mystery'),
  scene('ou_wheel_arms_1', 'On the bridge', 'It comes up under you, broad as a cart and heavy. The planks jump. You keep your feet and your head, and it looks at you with one flat eye before it sinks.', [
    { text: 'Hold your ground', outcomes: [{ text: 'It goes upstream. You mean to know where.', effects: [out('wheel.trail.1')] }] },
  ], 'mystery'),
  scene('ou_wheel_arms_2', 'Where it came ashore', 'Crushed reeds, a scale like a roof slate, and drag marks that end at the north stone. It is coming out at night because the race is silting.', [
    { text: 'Take the scale to the mill', outcomes: [{ text: 'Whatever you decide, you will be deciding it standing next to it.', effects: [out('wheel.trail.2')] }] },
  ], 'mystery'),
  scene('ou_wheel_beast_1', 'In the reeds', "A bed pressed flat, big enough for a pony, and a torn flank's worth of scales. It has been hurt on the mill grating.", [
    { text: 'Leave it a fish', outcomes: [{ text: 'It will want the shallows tonight, where the water is soft.', effects: [out('wheel.trail.1')] }] },
  ], 'mystery'),
  scene('ou_wheel_beast_2', 'In the shallows', 'It lets you into the water with it, which is the whole of the trust it has. The wound is ugly and clean. It keeps looking toward the mill.', [
    { text: 'Stay until it sleeps', outcomes: [{ text: 'It wants the deep pool behind the wheel. It was there before the mill.', effects: [out('wheel.trail.2')] }] },
  ], 'mystery'),
  scene('ou_wheel_town_1', 'The bill for the sill', "On the stone by the far bank is the mason's mark from Hollis's oldest page: FOR THE KEEPER'S DOOR, SHUT SEVEN YEARS AT A TIME.", [
    { text: 'Note it down', outcomes: [{ text: 'There was a second race once, by the willow.', effects: [out('wheel.trail.1')] }] },
  ], 'mystery'),
  scene('ou_wheel_town_2', 'The old race', 'Sounding with a pole you find it: the old channel, choked but whole. Cleared, it would take the river round the wheel.', [
    { text: 'Mark the line', outcomes: [{ text: 'Now there are two answers, and the town can afford either.', effects: [out('wheel.trail.2')] }] },
  ], 'mystery'),
  scene('ou_wheel_last_arcane', 'The sill', 'You kneel at the sill with the mark copied true. Under the water it waits, very still, to hear which way you will cut it.', [
    { text: 'Renew the holding-ward', outcomes: [{ text: 'The mark takes. The long back sinks and does not come up. The wheel turns the right way and stays.', effects: [out('wheel.end.bound')] }] },
    { text: 'Cut the ward open', outcomes: [{ text: 'The last stroke goes through the old line. The water heaves once, and something very large goes past your knees into the deep pool, not looking back.', effects: [out('wheel.end.freed')] }] },
    { text: 'Not tonight', outcomes: [{ text: 'It will keep until you are sure.', effects: [] }] },
  ], 'mystery'),
  scene('ou_wheel_last_arms', 'The sill', 'It is in the race, between you and the wheel, and the wheel cannot turn with it there.', [
    { text: 'Drive it behind the old grating', outcomes: [{ text: 'It takes an hour and a boat-hook and most of your wind. The grating drops. The wheel turns.', effects: [out('wheel.end.bound')] }] },
    { text: 'Break the grating and let it by', outcomes: [{ text: 'Three blows on the rusted pin. It slides past you into the deep pool, close enough to touch, which you do.', effects: [out('wheel.end.freed')] }] },
    { text: 'Not tonight', outcomes: [{ text: 'It will keep until you are sure.', effects: [] }] },
  ], 'mystery'),
  scene('ou_wheel_last_beast', 'The sill', 'It has followed you here. The mill wants the race, and so does it.', [
    { text: 'Settle it in the old pen below the sill', outcomes: [{ text: 'It goes because you ask. It is not pleased. The wheel turns.', effects: [out('wheel.end.bound')] }] },
    { text: 'Open the way to the deep pool', outcomes: [{ text: 'You lift the board and step back. It pauses beside you a long moment before it goes.', effects: [out('wheel.end.freed')] }] },
    { text: 'Not tonight', outcomes: [{ text: 'It will keep until you are sure.', effects: [] }] },
  ], 'mystery'),
  scene('ou_wheel_last_town', 'The sill', "Odo's lantern, Hollis's page and your own pole. It comes to the surface to look at all three.", [
    { text: "Shut the keeper's door for seven years", outcomes: [{ text: 'The old board drops into its slot as if it remembered. The wheel turns.', effects: [out('wheel.end.bound')] }] },
    { text: 'Clear the old race and give it the pool', outcomes: [{ text: 'It takes till dawn and four neighbours. When the water finds the old way round, so does it.', effects: [out('wheel.end.freed')] }] },
    { text: 'Not tonight', outcomes: [{ text: 'It will keep until you are sure.', effects: [] }] },
  ], 'mystery'),
  scene('ou_wheel_end_bound', 'A wheel that goes one way', 'Odo listens to the whole of it with his hand on the wheel-post. "Shut in, then." He nods slowly. "Seven years is somebody\'s job again. I will write it on the door."', [
    { text: 'Shake his hand', outcomes: [{ text: '"Carry for me any time. I will pay what it is worth."', effects: [out('wheel.report')] }] },
  ], 'npc'),
  scene('ou_wheel_end_freed', 'Something in the pool', 'Odo goes and looks at the deep pool for a long while. "It was here first," he says at last. "My grandmother used to throw it crusts. I thought she was soft."', [
    { text: 'Stand with him', outcomes: [{ text: 'He breaks his crust in two and gives you half to throw.', effects: [out('wheel.report')] }] },
  ], 'npc'),
  scene('ou_wheel_visit', 'Left in the shallows', 'A ripple, very broad, and on the flat stone at your feet a freshwater pearl still wet.', [
    { text: 'Pick it up and say thank you', outcomes: [{ text: 'Something slaps the water once, far off.', effects: [out('wheel.visit')] }] },
  ], 'mystery'),
  after('bound', 'Odo, listening', '"I still wake to listen. Then I hear it going the right way and I am cross at myself for waking."'),
  after('freed', 'Odo, with crusts', '"It takes the crusts now. Do not tell Hollis I have named it."'),
]);
