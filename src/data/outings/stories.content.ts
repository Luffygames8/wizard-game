/**
 * Each townsperson's own story: three scenes, found only by being there. The first opens when the hero has done them a turn, the second at a place
 * (sometimes only at an hour), the third back with them. Each ends in a keepsake and in new things that person says afterwards. Nothing expires.
 */
import { content } from '../schemas';
import type { Effect } from '../schemas';

type Choice = [say: string, reply: string, step?: string];
const out = (step: string): Effect => ({ op: 'outing', step } as unknown as Effect);
const scene = (id: string, title: string, text: string, choices: Choice[], kind: 'npc' | 'mystery' = 'npc') => ({
  id, title, text, decks: ['outing:scene'], kind,
  choices: choices.map(([say, reply, step]) => ({ text: say, outcomes: [{ text: reply, effects: step ? [out(step)] : [] }] })),
});
/** What they talk about once their story is done: ordinary talk, so it gains nothing. */
const after = (npc: string, key: string, choice: string, title: string, text: string) => ({
  id: `sp_after_${key}_${choice}`, title, text, decks: [`talk:${npc}`], kind: 'npc' as const, cooldown: 1,
  cond: { flagIs: { id: `outing:story:${key}`, value: choice } },
  choices: [{ text: 'Stay a moment', outcomes: [{ text: 'You do. It is easy company now.', effects: [] }] }],
});

export default content('event', [
  // ---- Odo and the wheel
  scene('ou_odo_1', 'The wheel\'s bad tooth', 'Odo waits until the square is quiet. "Hear that? Behind the mill. Every turn, a knock. My grandmother would have had it out in a day. I cannot get down there any more. Look at the wheel for me, from the wall."',
    [['Say you will look', '"Stand where the wall is mossy, and count the knocks."', 'story.odo'], ['Another day', '"It has knocked since harvest. It can knock a while yet."']]),
  scene('ou_odo_2', 'Behind the mill', 'You lie along the wall and watch the wheel come round. One wooden tooth is split, and wedged in the split is something that is not wood: a little brass weight, green with years.',
    [['Work it free', 'The knock stops. In the quiet you can hear the whole river.', 'story.odo']], 'mystery'),
  scene('ou_odo_3', 'Her smallest weight', 'Odo turns the weight over for a long time. "She lost this the spring I was born. Blamed my father till she died." He sets it on the scale, where it balances nothing. "What do I do with a thing like that?"',
    [['"Keep it by the scales"', '"No. It has been still long enough." He presses it into your hand. "Take it somewhere."', 'story.odo.stay'],
      ['"Tell your father\'s side of it"', 'He is quiet, then he laughs, wetly. "He would have liked that." He presses the weight into your hand.', 'story.odo.tell']]),
  after('hl_miller_odo', 'odo', 'stay', 'Odo, weighing', '"Wheel runs sweet. I keep listening for the knock and being cheated of it." He nods at your pocket. "Still got her weight? Good."'),
  after('hl_miller_odo', 'odo', 'tell', 'Odo, weighing', '"I told my sister about the weight. About Father. We had not spoken since the thaw before last." He fusses with a sack. "She is coming at midsummer."'),

  // ---- Wren and the night flower
  scene('ou_wren_1', 'The night flower', '"You can be sent for things," Wren says, as if it pains her. "There is moonwort by the young willow. It only opens after dark, and I no longer go over that bridge after dark. I want to know if it is still there."',
    [['Say you will go after dark', '"Do not pick it. Look, and come and tell me."', 'story.wren'], ['Another time', '"It has waited for me nine years."']]),
  scene('ou_wren_2', 'Moonwort', 'By moonlight the willow bank is another place. Low in the roots, three pale flowers stand open, and a child\'s name is scratched into the stone beside them, very old and very neat: WREN.',
    [['Look, and leave them be', 'You remember how many there are, and which way they face.', 'story.wren']], 'mystery'),
  scene('ou_wren_3', 'Three of them', '"Three," Wren repeats. She sits down on an upturned pot. "There was one, when I scratched that." For a while she only looks at her hands.',
    [['"You could go and see them"', '"I could, if somebody walked beside me." She drops her old gloves in your lap. "For your trouble, and for the walk you now owe me."', 'story.wren.walk'],
      ['"They are doing well on their own"', '"Yes. They are, are they not." She drops her old gloves in your lap. "Things do, if you let them."', 'story.wren.leave']]),
  after('hl_herbalist_wren', 'wren', 'walk', 'Wren among the herbs', '"We went," says Wren, who has plainly told nobody else. "Four of them now. You walk too fast, by the way."'),
  after('hl_herbalist_wren', 'wren', 'leave', 'Wren among the herbs', '"I dream about them some nights. I like it better than going." She hands you a mint leaf without looking.'),

  // ---- Bramble and the heron
  scene('ou_bramble_1', 'The old grey one', 'Bramble speaks low. "You found her, so you can sit still. There is a heron on the far bank, early. She and I have looked at each other for thirty years. My eyes have gone. Go at dawn and tell me how she stands."',
    [['Say you will sit at dawn', '"Do not wave. Nothing good was ever waved at."', 'story.bramble'], ['Another time', '"She will be there. One morning she will not."']]),
  scene('ou_bramble_2', 'Dawn on the far bank', 'You sit until your legs sleep. The heron comes down out of the mist and stands on one leg, the left, the other held a little wrong. She looks at you for a very long time, and allows it.',
    [['Sit until she leaves', 'She lifts off low and slow toward the meadow, where an old man keeps his window.', 'story.bramble']], 'mystery'),
  scene('ou_bramble_3', 'How she stands', '"On the left," you tell him. Bramble closes his eyes. "The right one hurts her, then. Same as mine." He is pleased and sorry at once.',
    [['"Should we help her?"', '"We leave fish in the shallows and pretend we did not." He ties a little bell into your hand. "She will know you by it."', 'story.bramble.help'],
      ['"She seemed content"', '"Then let her be content." He ties a little bell into your hand. "You saw her properly. That is rare."', 'story.bramble.watch']]),
  after('hl_tamer_bramble', 'bramble', 'help', 'Old Bramble on the green', '"The fish go. She pretends not to notice where from." He almost smiles. "Good manners, that bird."'),
  after('hl_tamer_bramble', 'bramble', 'watch', 'Old Bramble on the green', '"Still on the left leg," he says, though he cannot have seen it. "I hear the children say so."'),

  // ---- Hollis and the boundary
  scene('ou_hollis_1', 'The missing boundary', '"I hear you finish what you carry." The Reeve turns the ledger round. "The town\'s south boundary is \'the wall where the lights are\'. No Reeve since has known what it means, and a neighbour is disputing it. Go and stand by the orchard wall after nightfall."',
    [['Say you will find out', '"Bring me what you see. Not what you think I want."', 'story.hollis'], ['Not now', '"The neighbour is very patient. I am not."']]),
  scene('ou_hollis_2', 'Where the lights are', 'Fireflies rise along one stretch of the old wall and nowhere else. Where they are thickest, a boundary stone lies on its face under the ivy, cut with the town\'s mark.',
    [['Note the stone and the place', 'Twelve paces from the sign. You count them again to be sure.', 'story.hollis']], 'mystery'),
  scene('ou_hollis_3', 'What you saw', 'The Reeve hears it all and writes in a small square hand. Then she reads it back. "The stone moves the line four paces. Against us."',
    [['"Write it as it is"', 'She looks at you for a moment, and does. "Good." She takes an old cloak from the peg. "The town owes you for an honest answer."', 'story.hollis.honest'],
      ['"Nobody else has seen it"', '"You have," she says, and writes the four paces down. She takes an old cloak from the peg. "For asking me out loud, rather than moving the stone."', 'story.hollis.asked']]),
  after('hl_reeve_hollis', 'hollis', 'honest', 'The Reeve on her rounds', '"Four paces of nettles to the neighbour, and now they lend us their ox at harvest." She allows herself a nod to you.'),
  after('hl_reeve_hollis', 'hollis', 'asked', 'The Reeve on her rounds', '"I have been asked twice since to forget a number." She taps the ledger. "It helps to remember saying no to you."'),
]);
