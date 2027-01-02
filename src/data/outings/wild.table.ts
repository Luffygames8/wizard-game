/**
 * Things the seasons leave about Millbrook. Each lies at one place in one season, some only at one end of the day, and is found once in a life by going
 * there; one missed comes round again next year. The hero gives it to one of two people who would each make something different of it, or keeps it.
 */
export type Who = 'odo' | 'wren' | 'bramble' | 'hollis';
export type Time = 'dawn' | 'dusk' | 'night';
export interface Wild {
  id: string; season: 'spring' | 'summer' | 'autumn' | 'winter'; map?: 'millbrook_orchard' | 'millbrook_road'; mark: string; time?: Time;
  /** what is practised by working out what it is */
  craft: 'smithing' | 'alchemy' | 'bond' | 'research' | 'exploration';
  title: string; text: string;
  give: readonly [readonly [Who, string], readonly [Who, string]];
  keep: string;
}
export const WILD: readonly Wild[] = [
  // spring
  { id: 'spawn', season: 'spring', mark: 'bridge_shallows', craft: 'alchemy', title: 'Gold in the frogspawn',
    text: 'Among the ordinary black-eyed spawn under the bridge is one clump flecked with gold. It turns slowly, against the current.',
    give: [['wren', '“Do not touch it. Who else knows? Good. We will watch it hatch and write down the colour of every one.”'], ['hollis', '“Is it a danger? No? Then it goes in the town book as a blessing, before somebody decides otherwise.”']],
    keep: 'You visit it every few days. The froglets leave in a hurry, and one looks back.' },
  { id: 'nail', season: 'spring', mark: 'mill_wall', craft: 'smithing', title: 'A square nail the length of your hand',
    text: 'The spring water has washed a long square nail out of the mill wall. It is hand drawn and hardly rusted.',
    give: [['odo', 'Odo weighs it in his palm. “My grandfather’s. He said he hid a bad one in the wall. This is not bad at all. Liar.”'], ['hollis', '“So the mill is older than the deed says.” She looks delighted and then very tired.']],
    keep: 'You hang it from a cord and find yourself judging other nails.' },
  { id: 'shell', season: 'spring', mark: 'hollow_log', time: 'dawn', craft: 'bond', title: 'Half a blue egg',
    text: 'Half an eggshell, sky blue and bigger than any hen’s, lies in the mouth of the log. It is still faintly warm.',
    give: [['bramble', 'Bramble goes very quiet. “Stone plover. They have not nested here since I was small. Nobody goes near that log. I mean it.”'], ['wren', '“Ground this and it takes the sting out of anything. I will not. But I could.” She puts it on her highest shelf.']],
    keep: 'You wrap it in wool. Some mornings you are sure the blue has changed.' },
  { id: 'coin', season: 'spring', mark: 'stone_west', craft: 'research', title: 'A coin with a hole in it',
    text: 'Frost has lifted the earth at the foot of the west stone. A thin coin sits on top, holed and stamped with a wheel.',
    give: [['hollis', '“A road toll token. We charged to enter this town.” A pause. “Please do not tell the council.”'], ['odo', '“A wheel! That is a miller’s token. We were money once.” He has never looked so tall.']],
    keep: 'You rub it with your thumb until the spokes come clear. There are seven, which is odd for a wheel.' },
  { id: 'flower', season: 'spring', map: 'millbrook_orchard', mark: 'old_steps', craft: 'exploration', title: 'Violets in a line',
    text: 'White violets grow on the old steps in a perfectly straight line, one to a stair, going down.',
    give: [['wren', '“Flowers do not count.” She comes to see. She counts them twice. “Someone planted these. Someone still weeds them.”'], ['bramble', '“Something walks there at the same time every night and drops seed off its feet. Hedgehog. A very punctual hedgehog.”']],
    keep: 'You leave them where they are and make the walk your own.' },
  // summer
  { id: 'glass', season: 'summer', mark: 'heron_reeds', craft: 'smithing', title: 'Green glass, worn smooth',
    text: 'The low water has left a fist of green glass among the reeds. There is a bubble in it that moves when you tilt it.',
    give: [['odo', '“Lamp glass. The mill had green lamps once, so the barges knew not to moor.” He sets it in the window.'], ['bramble', 'Bramble holds it to the goat, who considers it seriously. “She likes it. She likes nothing. It is hers now, sorry.”']],
    keep: 'You look at the town through it. Everything is underwater and quite calm.' },
  { id: 'comb', season: 'summer', mark: 'carved_tree', craft: 'bond', title: 'Honeycomb in the old beech',
    text: 'Wild bees have moved into the split beech. A broken piece of comb lies on the roots, still heavy.',
    give: [['wren', '“Wild comb. There is a fever salve that wants exactly this and I have been using the wrong kind for years.”'], ['bramble', '“Then we leave them the rest and I tell the boys it is wasps.” It is the most devious thing you have heard Bramble say.']],
    keep: 'You eat it on the spot, as is traditional, and get it in your hair, as is also traditional.' },
  { id: 'glow', season: 'summer', mark: 'stream_ford', map: 'millbrook_road', time: 'night', craft: 'alchemy', title: 'A stone that glows',
    text: 'One flat stone in the ford gives off a faint green light. Lifted out of the water, it goes dark. Put back, it wakes.',
    give: [['wren', '“Moss. A moss that lights when wet. Do you understand what this means for reading in the bath?”'], ['hollis', '“Carters cross here at night.” By the end of the week there are five stones in a row and nobody has fallen in since.']],
    keep: 'It lives in a jar by your bed and is very slightly too bright.' },
  { id: 'horseshoe', season: 'summer', map: 'millbrook_road', mark: 'broken_cart', craft: 'smithing', title: 'A shoe from a very small horse',
    text: 'In the baked ruts by the cart is a horseshoe no wider than your palm, nails still in it.',
    give: [['bramble', '“Carter’s pony. She will be going lame.” Bramble is pulling on boots before you finish. The carter buys a round.'], ['odo', '“I have shod a mill horse, a donkey and once, by mistake, a cow. Never anything this dainty.” It goes over the door.']],
    keep: 'You nail it over your own door. Only something very small could have bad luck getting past.' },
  { id: 'list', season: 'summer', mark: 'stone_north', time: 'dusk', craft: 'research', title: 'A list under a stone',
    text: 'A folded paper is tucked under the north stone: six names, each with a small sum, and three of them crossed through.',
    give: [['hollis', 'She reads it twice and closes the door. “Debts being forgiven, one a month. We will not find out who. We will not try.”'], ['odo', 'Odo goes pink from the neck up. “Give that here. No. Yes. You never saw it.” His is the handwriting.']],
    keep: 'You put it back under the stone. The next week a fourth name is crossed through.' },
  // autumn
  { id: 'cap', season: 'autumn', mark: 'sage_clearing', time: 'dawn', craft: 'alchemy', title: 'A ring of red caps',
    text: 'A perfect ring of red mushrooms has come up overnight among the sage. Inside it the grass is dry, though everything else is soaked.',
    give: [['wren', '“Eat one and you will see your ancestors, briefly, from close to.” She dries them and labels the jar NO.'], ['bramble', '“Goats.” Bramble is already running. The ring is fenced by noon with whatever was to hand, mostly a door.']],
    keep: 'You sit in the middle for a while. It is dry, and nothing at all happens, very pleasantly.' },
  { id: 'feather', season: 'autumn', mark: 'tracks_green', craft: 'bond', title: 'A barred feather as long as your arm',
    text: 'It lies on the green in broad daylight. Nobody seems to have seen what left it.',
    give: [['bramble', '“Great owl. Passing through. Bring the kids in at dusk, both sorts.” The town does, grumbling, for a week.'], ['hollis', 'She cuts a pen from it. The minutes that month are enormous.']],
    keep: 'You stick it in your hat and are insufferable.' },
  { id: 'acorn', season: 'autumn', map: 'millbrook_road', mark: 'road_lookout', craft: 'exploration', title: 'One silver acorn',
    text: 'On the lookout cairn, placed on top, is an acorn the grey of old silver. No oak grows within sight.',
    give: [['odo', '“Plant it,” says Odo at once, and then cannot decide where for three days. The sapling is ordinary green. He is not discouraged.'], ['wren', '“I could split it and know.” She does not split it. It sits on her table and she talks to it.']],
    keep: 'You carry it in a pocket. It is always the first thing your fingers find.' },
  { id: 'apple', season: 'autumn', mark: 'orchard_wall', craft: 'research', title: 'An apple with writing on it',
    text: 'A windfall by the gap in the fence has pale letters on its red skin, where someone shaded it from the sun: ASK ME.',
    give: [['odo', 'Odo laughs until he has to sit. “That is how I asked my wife. Somebody is about to be very happy or very ill.”'], ['hollis', '“I have had this on my desk an hour and I want to know who, and I know it is none of the town’s business. Take it away.”']],
    keep: 'You eat the question. Two days later a girl at the well looks at you, then thoughtfully at someone else.' },
  { id: 'key', season: 'autumn', mark: 'tracks_bank', craft: 'research', title: 'A key in the mud',
    text: 'A small brass key is pressed into the bank among the bird tracks. Its tag has one word left: “winter”.',
    give: [['hollis', '“The winter store. We broke that lock in my second year.” She turns the key over, and apologises to it.'], ['wren', '“My mother’s.” Wren does not say what it opened. She holds it for a long moment and thanks you properly.']],
    keep: 'You try it in every lock you meet. You are up to thirty-one.' },
  // winter
  { id: 'ice', season: 'winter', mark: 'willow_bank', time: 'dawn', craft: 'exploration', title: 'Rings in the ice',
    text: 'Under the willow the ice has frozen in rings, one inside another, with a single leaf at the centre.',
    give: [['odo', '“Eddy under there. That is where the wheel silts from.” He spends the thaw digging and is proven, unbearably, right.'], ['bramble', '“Otter hole in the middle. They keep it open by breathing on it.” You both lie on your fronts until your chins freeze.']],
    keep: 'You draw it before the sun gets to it. The drawing is not as good, but it lasts.' },
  { id: 'wool', season: 'winter', mark: 'stone_east', craft: 'bond', title: 'Red wool on the far stone',
    text: 'A single red thread has been tied around the leaning stone across the river, freshly, over the faded ends of many others.',
    give: [['wren', '“For a sick beast. People tie it and do not say. I will leave a poultice at the foot and not say either.”'], ['bramble', '“That is Nessa’s ewe, then.” Bramble goes that evening. The ewe is rude about it and recovers.']],
    keep: 'You tie your own beside it, thinking of nothing in particular, and then of someone.' },
  { id: 'soot', season: 'winter', map: 'millbrook_road', mark: 'waystation', time: 'dusk', craft: 'research', title: 'A drawing in the soot',
    text: 'Someone sheltering at the waystation has drawn the whole valley on the chimney breast with a burnt stick, and marked one spot with a cross.',
    give: [['hollis', 'She has it copied before the damp takes it. The cross is a well nobody remembered. In August it matters a great deal.'], ['odo', '“That is my mill. They gave it two wheels.” He looks at it a long time. “Would fit two.”']],
    keep: 'You copy it onto the back of something important and walk to the cross. There is a very good view.' },
  { id: 'bell', season: 'winter', map: 'millbrook_orchard', mark: 'forked_rock', craft: 'smithing', title: 'A cracked sheep bell',
    text: 'Wedged in the fork of the grey rock, higher than any sheep has ever been, is a cracked bronze bell.',
    give: [['odo', 'He cannot mend it and tries for a month. It rings now, badly, at mealtimes.'], ['bramble', '“Pella’s. Lost the night of the big snow.” Bramble does not say who Pella was, and rings it once.']],
    keep: 'You wedge it back, a little higher.' },
  { id: 'smoke', season: 'winter', mark: 'marked_stone', time: 'night', craft: 'alchemy', title: 'Frost that will not settle',
    text: 'Everything is white tonight except the marked stone, which is bare and faintly steaming.',
    give: [['wren', '“Warm spring underneath.” By the new year she has a bed of winter cress the whole town pretends not to envy.'], ['hollis', '“Then that is why the old people met here.” She moves the midwinter notice, and everyone is warmer for it.']],
    keep: 'You sit on it with your back to the wind until your legs are cooked and your ears are not.' },
];

/** gifts to one person before they show what they have made of them */
export const SHELF_AT = 4;
export const SHELF: Record<Who, { npc: string; title: string; text: string; reply: string }> = {
  odo: { npc: 'hl_miller_odo', title: 'Odo’s window', text: 'Odo has put up a shelf in the mill window and set out everything you brought, each on its own square of sacking. Carters stop to look. “I tell them a different story for each,” he says. “Some are true.”', reply: 'He insists you take a purse. “Admission,” he says. “They have been paying.”' },
  wren: { npc: 'hl_herbalist_wren', title: 'Wren’s labelled shelf', text: 'Wren has given your finds a shelf of their own, every one labelled, with the date and your name. “People forget who noticed,” she says. “I do not care for it.”', reply: 'She gives you a twist of silverleaf from the best of her drying, and will not hear about it.' },
  bramble: { npc: 'hl_tamer_bramble', title: 'Bramble’s walk', text: '“You see things,” says Bramble, who has been saving this up. “Come round the top field. I will show you what I look at.” It takes the whole morning and you will not walk past a hedge the same way again.', reply: 'At the end Bramble gives you a draught from their own satchel. “For when you are out looking.”' },
  hollis: { npc: 'hl_reeve_hollis', title: 'A page in the town book', text: 'Hollis turns the town book round. There is a page headed with your name, and under it every thing you carried in, and what came of it. “Nobody has had a page who was not born, married or fined.”', reply: '“There is a finder’s fee in the old rules. I looked it up. I had to look quite hard.”' },
};
