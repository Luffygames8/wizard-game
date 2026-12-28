/**
 * Millbrook outings (docs/WORLD_ACTIVITIES_SPEC.md): short authored scenes for things found and done on foot. Never drawn at random: the outings system
 * starts each one from saved state. Every reward and state change is the `outing` effect, so the rules live in one place (src/systems/outings).
 */
import { content } from '../schemas';
import type { Cond, Effect } from '../schemas';

type Choice = [say: string, reply: string, step?: string, show?: Cond];
const out = (step: string): Effect => ({ op: 'outing', step } as unknown as Effect);
const scene = (id: string, title: string, text: string, choices: Choice[], kind: 'npc' | 'mystery' = 'npc') => ({
  id, title, text, decks: ['outing:scene'], kind,
  choices: choices.map(([say, reply, step, show]) => ({ text: say, ...(show ? { show } : {}), outcomes: [{ text: reply, effects: step ? [out(step)] : [] }] })),
});

export default content('event', [
  // ---- Odo's rounds: carry a parcel across town, report back
  scene('ou_round_wren', 'A sack for the herb garden', 'Odo slaps a small sack of bran on the counter. "For Wren, for her mulch. She is in her garden, down past the south road. My knees are not."',
    [['Take the sack', '"Good. Tell me when it is in her hands, not on her step."', 'round.take'], ['Not now', '"It is bran. It will keep."']]),
  scene('ou_round_hollis', 'The Reeve\'s flour', '"The Reeve\'s flour," says Odo, tying it off twice. "She is on the square by day. Do not let her count it in the rain."',
    [['Take the flour', '"Twice tied. Do not be clever with the knots."', 'round.take'], ['Not now', '"Then she waits, and tells me about it."']]),
  scene('ou_round_bramble', 'Oats for Bramble', '"Oats for old Kettering. He says they are for the animals." Odo\'s face says he has seen him eat them. "South meadow, most days."',
    [['Take the oats', '"Mind the goat. There is always a goat."', 'round.take'], ['Not now', '"The goat will be heartbroken."']]),
  scene('ou_give_wren', 'Bran for Wren', 'Wren takes the sack without looking up, weighs it in one hand and nods. "He puts a little extra in. He thinks I do not notice."',
    [['Hand it over', '"Tell him the sage came back. He asked in the autumn and pretends he did not."', 'round.give']]),
  scene('ou_give_hollis', 'Flour for the Reeve', 'Reeve Hollis checks both knots before she takes it. "Odo\'s knots. Good. At least something in this town is accounted for."',
    [['Hand it over', '"Tell him it arrived dry, and put it in exactly those words."', 'round.give']]),
  scene('ou_give_bramble', 'Oats for Bramble', 'Bramble opens the sack and a brown nose arrives before he can. "Hers first," he says. "Then mine."',
    [['Hand it over', '"She saw you carry it. That counts for something, with her."', 'round.give']]),
  scene('ou_round_first', 'The first round', 'Odo hears you out and counts coins onto the counter one at a time. "You came back to say so. Most do not." He looks past you at the mill. "My grandmother said the old millers left their tallies where the water could hear them. Never found out what she meant. Ask the stones, she said."',
    [['Take the coins', '"Come by another season. There is always something to carry."', 'round.pay']]),
  scene('ou_round_done', 'Delivered', 'Odo counts your coins out. "In their hands?" In their hands. "Then we are square."',
    [['Take the coins', '"Another season, another sack."', 'round.pay']]),

  // ---- Wren's basket: gather one herb from where it grows
  scene('ou_basket_sage', 'Wren\'s basket: sage', '"I am out of grey sage, and mine is sulking. There is a wild clump behind the inn, where the trees open. You go round by the west side of the building. Cut above the second leaf."',
    [['Take the knife and go', '"Above the second leaf. Say it back to me." You do.', 'basket.take'], ['Another time', '"The cough can wait a little. Not forever, but herbs are patient."']]),
  scene('ou_basket_yarrow', 'Wren\'s basket: yarrow', '"Yarrow. Flat white heads, south meadow, past the orchard road. Do not bring me hemlock. They are not alike if you look, which is the point."',
    [['Take the knife and go', '"Look first. Cut second."', 'basket.take'], ['Another time', '"Very well. It is not going anywhere."']]),
  scene('ou_basket_willow', 'Wren\'s basket: willow bark', '"Willow bark, for fevers. The young one on the far bank, over the bridge. A thumb\'s length from a side branch, never round the trunk."',
    [['Take the knife and go', '"Never round the trunk. A tree remembers that longer than you will."', 'basket.take'], ['Another time', '"Then nobody is allowed a fever."']]),
  scene('ou_pick_sage', 'Grey sage', 'The clearing is warm and very quiet. The sage is where she said, smelling of kitchens.', [['Cut it above the second leaf', 'You fill your pocket and leave the rest to spread.', 'basket.pick']]),
  scene('ou_pick_yarrow', 'Yarrow', 'White heads, feathery leaves, and no spotted stems. This is the one.', [['Cut a good handful', 'It smells sharp and green on your fingers.', 'basket.pick']]),
  scene('ou_pick_willow', 'The willow', 'The willow leans out over the water, and there is a side branch at a comfortable height.', [['Peel a thumb\'s length', 'The bark comes away clean and bitter-smelling. The trunk is untouched.', 'basket.pick']]),
  scene('ou_thanks_sage', 'Sage for Wren', 'Wren rubs a leaf and smells her thumb. "Cut where I said. You can be trusted with a knife, which is rarer than you would think."', [['Give her the sage', '"Sit a moment. I will tell you which of these will kill you."', 'basket.give']]),
  scene('ou_thanks_yarrow', 'Yarrow for Wren', 'Wren turns every stem over, one by one, and finds nothing to complain of. She looks faintly disappointed.', [['Give her the yarrow', '"No hemlock. Good. I had a speech ready."', 'basket.give']]),
  scene('ou_thanks_willow', 'Bark for Wren', '"Side branch," says Wren, examining the curl of bark. "And you left the trunk. The tree and I are both obliged."', [['Give her the bark', '"There is a child at the tannery who will sleep tonight because of that."', 'basket.give']]),

  // ---- Bramble's wanderer: follow the signs, find her, choose how to bring her home
  scene('ou_wander_ask', 'Bramble is looking for someone', 'Bramble keeps glancing past your shoulder. "Burdock. The kid with one white ear. She has been gone since the morning milk, and my legs are not what they were."',
    [['Say you will look', '"Start at the edge of the green, where the ground is soft. She is not clever. She is only quick."', 'wander.start'], ['Say you cannot just now', '"No. Well. She knows where the food is."']]),
  scene('ou_track_green', 'Small hoofprints', 'Little split prints, deep at the front. Whatever made them was skipping, and it was heading off toward the river.', [['Follow where they point', 'The near bank, then.', 'wander.green']]),
  scene('ou_track_bank', 'Prints in the mud', 'The prints reach the water, think better of it, and turn back north, toward the trees behind the inn.', [['Follow them north', 'Somewhere quiet, with grass. There is a gap on the west side of the inn.', 'wander.bank']]),
  scene('ou_found', 'A white ear', 'One white ear sticks out of the hollow log. The rest of Burdock is wedged comfortably inside it, chewing.',
    [['Sit down and wait for her', 'It takes most of an hour. At last she backs out, climbs into your lap, and lets herself be walked home.', 'wander.waited'],
      ['Coax her out with your bread', 'Out she comes at once. She follows the last of the crust all the way home, and looks at your pockets from then on.', 'wander.coaxed']]),
  scene('ou_wander_waited', 'Burdock is home', 'Bramble watches you come across the meadow with the kid at your heel and no rope on her. He is quiet for a long while. "You waited for her," he says. "Did you know that is the whole of it? Most people never learn it."', [['Sit with him a while', 'He shows you how to hold your hand so an animal can decide for itself.', 'wander.report']]),
  scene('ou_wander_coaxed', 'Burdock is home', '"Bread," says Bramble, watching her try to climb into your coat. "Well, she is home, and I thank you for it. But now she thinks you are a bakery. You had better visit her."', [['Promise to visit', '"The log. She has decided it is hers."', 'wander.report']]),
  scene('ou_visit', 'Burdock, at her log', 'There is a scuffle inside the hollow log and a white ear appears. She has been expecting you, or your pockets.', [['Scratch behind the white ear', 'She leans into it until you both nearly fall over.', 'wander.visit']]),

  // ---- the millers' stones: four lines, found in any order, then something behind the mill
  scene('ou_stone_north', 'The north stone', 'Under the moss, cut deep: WHEN THE ROAD BRINGS GRAIN. Beneath it, a small millwheel and the letters H.T.', [['Remember the line', 'Somebody wanted this read, one stone at a time.', 'stone.north']], 'mystery'),
  scene('ou_stone_east', 'The leaning stone', 'You part the reeds. COUNT IT BY THE WATER. The same small wheel, and A.T.', [['Remember the line', 'The same hand cut this, or was taught by the same hand.', 'stone.east']], 'mystery'),
  scene('ou_stone_west', 'The chipped stone', 'Brush away the road dust: OWE NO ONE A HANDFUL. A wheel, and M.T.', [['Remember the line', 'A millers\' rule, by the sound of it.', 'stone.west']], 'mystery'),
  scene('ou_stone_beech', 'Names in the beech', 'Among the grown-over names, one is older and neater than the rest: a wheel, TALLOW, and THE WALL REMEMBERS.', [['Remember the line', 'The wall. There is only one wall in Millbrook a miller would mean.', 'stone.beech']], 'mystery'),
  scene('ou_box_child', 'The proud stone', 'When the road brings grain, count it by the water; owe no one a handful. The wall remembers. The proud stone in the mill wall shifts a finger\'s width and no further. It needs a grown arm.',
    [['Fetch Odo', 'Odo grumbles all the way round and stops grumbling when the stone comes out. Inside: a tin box of tally sticks, a hundred years of every family\'s grain, each one paid. He holds them a long time. "Tallow. That was my grandmother\'s name." He gives you the oldest stick to keep a day, and a coin.', 'box.odo'],
      ['Fetch the Reeve', 'Reeve Hollis kneels in the mud in her good skirt and draws out a tin box of tally sticks. "Proof," she says, "of who never owed anybody." She writes your name in the town book beside them.', 'box.hollis'],
      ['Leave it for now', 'The wall has waited this long.']], 'mystery'),
  scene('ou_box_grown', 'The proud stone', 'When the road brings grain, count it by the water; owe no one a handful. The wall remembers. The proud stone comes out in your hands. Behind it is a tin box: tally sticks, a hundred years of every family\'s grain, and a little purse of old silver.',
    [['Take it all to Odo', 'He turns the sticks over in silence. "Tallow. That was my grandmother\'s name." He will not hear of you leaving without something.', 'box.odo'],
      ['Take it to the Reeve', '"Proof of who never owed anybody," says Hollis, and writes your name in the town book beside them. She pays a finder\'s share, exactly.', 'box.hollis'],
      ['Keep the silver and put the sticks back', 'Nobody sees. The silver is good. The stone goes back a little crooked.', 'box.kept'],
      ['Leave it for now', 'The wall has waited this long.']], 'mystery'),
  scene('ou_tally_odo', 'The tally box', 'Odo has the tin box on a shelf above the scales, where the flour cannot get it. "I count honest," he says. "Turns out it runs in the family."', [['Look at it together', 'He reads you the names. Several are still living on the same doorsteps.', 'box.talk']]),
  scene('ou_tally_hollis', 'The town book', 'Hollis opens the town book to a page with your name on it. "I have had two families settle a quarrel over that wall since. Sticks do not lie."', [['Read the page', 'It says who found them, and on whose word the town keeps them.', 'box.talk']]),

  scene('ou_silver', 'The silver', 'Odo listens to all of it, the wall and the box and the silver in your pocket, without once interrupting. Then he waits.',
    [['Give him the silver', 'He counts it, puts it back in the tin with the sticks, and is quiet a while. "Took something to say that," he says.', 'box.own', { gold: { min: 25 } }],
      ['Say you have not got it all', '"Then come back when you have. It waited a hundred years."', undefined, { gold: { max: 24 } }], ['Say nothing more', '"Aye," says Odo, and goes back to his scales.']]),

  // ---- sightings: the same places hold something else at another hour
  scene('ou_see_heron', 'The heron', 'Through the gap in the reeds, a grey heron stands in the shallows with the early light on it. It does not move for a very long time, and neither do you.', [['Watch until it goes', 'It strikes once, lifts off, and is gone over the mill.', 'see.heron']]),
  scene('ou_see_frogs', 'The frog chorus', 'As the light goes, the shallows under the bridge start to tick and trill. A dozen small throats, all disagreeing.', [['Count them', 'You reach nineteen before they notice you, and all stop at once.', 'see.frogs']]),
  scene('ou_see_fireflies', 'Fireflies', 'Below the orchard fence, the dark is full of small green lamps going out and coming on again.', [['Sit where someone else has been sitting', 'You stay until you lose count of anything at all.', 'see.fireflies']]),
  scene('ou_hint_heron', 'Trodden reeds', 'A long three-toed print in the soft mud, and a silver scale. Whatever fishes here has been and gone. It looks like an early riser.', [['Remember to come early', 'Around first light, perhaps.', 'hint.heron']]),
  scene('ou_hint_frogs', 'Still water', 'Jelly-clusters of spawn cling to the weed, and nothing makes a sound. Whoever laid it saves their voice for later.', [['Remember to come back at dusk', 'Evening, perhaps.', 'hint.frogs']]),
  scene('ou_hint_fireflies', 'A sitting place', 'The grass is pressed flat where somebody has sat more than once, facing the orchard. There is nothing to see now. They must come for something after dark.', [['Remember to come back at night', 'After nightfall, then.', 'hint.fireflies']]),
  scene('ou_tell_sightings', 'What you have seen', 'You tell Bramble about the heron, the frogs and the green lamps. He listens with his eyes shut. "Morning, evening, night," he says. "You know more of this town than people born in it."', [['Stay while he talks', 'He tells you where each of them goes in winter, or where he believes they do.', 'see.tell']]),
]);
