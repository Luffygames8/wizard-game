/**
 * The other nine yearly customs (see custom.table.ts). Written as: the openings for each ending, the same for an apprentice who took over, then years two to
 * four by the choice before, and three "years on" openings that replace the repeats. Years one and four share choice ids, so year five follows on.
 */
import type { Custom, CustomChoice, CustomYear } from './custom.table';

type Say = readonly [id: string, say: string, reply: string];
type Trio = readonly [string, string, string];
const choices = (list: readonly Say[], rel: number): CustomChoice[] => list.map(([id, say, reply]) => ({ id, say, reply, rel }));
const keyed = (ids: readonly Say[], texts: Trio) => Object.fromEntries(ids.map(([id], i) => [id, texts[i]]));
function custom(head: Omit<Custom, 'years' | 'later'>, endings: Trio,
  w: { open: Trio; before: Trio; c1: readonly Say[]; o2: Trio; c2: readonly Say[]; o3: Trio; c3: readonly Say[]; o4: Trio; c4: readonly Say[]; later: Trio }): Custom {
  const first = endings.map(id => [id, '', ''] as const);
  const years: [CustomYear, CustomYear, CustomYear, CustomYear] = [
    { openings: keyed(first, w.open), before: keyed(first, w.before), choices: choices(w.c1, 2) },
    { openings: keyed(w.c1, w.o2), choices: choices(w.c2, 2) },
    { openings: keyed(w.c2, w.o3), choices: choices(w.c3, 3) },
    { openings: keyed(w.c3, w.o4), choices: choices(w.c4, 2) },
  ];
  return { ...head, years, later: w.later };
}

const O = 'hl_miller_odo', H = 'hl_reeve_hollis', W = 'hl_herbalist_wren', B = 'hl_tamer_bramble';

export const MORE: readonly Custom[] = [
  custom({ key: 'marget', title: 'Grinding supper', lead: 'There is supper at the mill after the first grinding', mark: 'mill_wall', season: 'summer', who: O }, ['key', 'rig', 'boy'], {
    open: [
      'Marget has set the table on the mill step with the key hanging from her belt where nobody can miss it. Odo pretends to miss it.',
      'Odo comes down to supper on the hoist, seated, waving. The rope creaks. The whole table holds its breath for the last yard.',
      'The third miller has been allowed to make the supper bread. It is as flat as a slate. Brother and sister are being kind about it in stereo.'],
    before: [
      'Marget sets the table on the mill step, the sluice key at her belt. She had it from Odo, on the advice of someone before you.',
      'Odo comes down to supper on a rope hoist that was strung before your time. He tells you the knots are not to be touched.',
      'The mill has a third miller because one before you said it should. That miller has baked, and it shows.'],
    c1: [['grace', 'Ask Odo to say something', 'He says the flour is good, sits, stands again, and says she is good too. Then he eats very fast.'],
      ['sacks', 'Carry the last sacks in before anyone eats', 'Supper is late and everyone is white to the eyebrows.'],
      ['neighbours', 'Fetch in whoever is passing', 'Nine sit down where four were meant to. The cheese is cut thinner.']],
    o2: [
      'Odo has prepared something to say this year, on the back of a flour bill, and cannot find the bill.',
      'The sacks are already in. Someone did it at dawn so that you would not have the chance.',
      'Passers-by have been passing on purpose since noon.'],
    c2: [['bill', 'Help him find the bill', 'It is in the loaf tin. The speech is mostly about weevils and it is very moving.'],
      ['wheel', 'Stop the wheel while they eat', 'The quiet is so strange that Marget lowers her voice.'],
      ['cloth', 'Lay a cloth, as if it were a real feast', 'She looks at the cloth a long while. It was their mother’s kind of thing.']],
    o3: [
      'The flour bill has been framed. It hangs by the door, weevils and all.',
      'They stop the wheel by habit now. Children come to hear it not turning.',
      'The cloth is out, with a new stain already and an argument about whose.'],
    c3: [['grace', 'Ask Marget to speak this time', '“To my brother,” she says, “who was wrong about the roof.” He raises his cup to it.'],
      ['sacks', 'Show someone young how to carry', 'Knees, not back. Odo, watching, says he wishes he had been told.'],
      ['neighbours', 'Send plates to those who cannot come', 'The plates come back, one of them with a pickle on it.']],
    o4: [
      'Marget has taken to speaking and it cannot now be stopped.',
      'The young one is carrying, knees bent, and instructing a younger one.',
      'There is a list of who gets a plate. It is longer than the table.'],
    c4: [['grace', 'Raise a cup to the mill', 'To the mill. It was here before all of them and intends to remain.'],
      ['sacks', 'Take one end of a sack for old times', 'It is heavier than it used to be, or something is.'],
      ['neighbours', 'Make room at the end', 'Someone you do not know sits. Nobody asks them why.']],
    later: [
      'The supper has moved up into the loft on account of rain, and the floor is being discussed.',
      'Odo sleeps through most of it in his chair and wakes to say it was better last year.',
      'Someone has asked Marget how it started. She tells it wrong, in Odo’s favour, and lets him notice.'] }),

  custom({ key: 'joss', title: 'Carters’ night', lead: 'The carters are wintering a night at the waystation', mark: 'waystation', map: 'millbrook_road', season: 'winter', who: H }, ['take', 'home', 'own'], {
    open: [
      'Joss has walked down from the toll on the second hill with a string of dried fish and the accounts, which do not need checking.',
      'Joss has brought a sack of the mill’s own flour and is making flat cakes on the hearthstone for whoever is on the road.',
      'You did not think Joss would come. The pack is by the door, unopened, which is how you know it is only for the night.'],
    before: [
      'The toll-keeper from the second hill has walked down with fish and accounts. “Somebody before you sent me up there,” says Joss.',
      'Joss the miller is making flat cakes on the hearth. “The one before you told me there was a place here,” says Joss, not looking up.',
      'A traveller named Joss sits by the fire, pack unopened. “The one before you left a choice with me,” Joss says. “I came to see the spot.”'],
    c1: [['news', 'Ask for the news of the road', 'A bridge out, a wedding, a two-headed calf that turns out to be two calves.'],
      ['fire', 'See to the fire all night', 'You are grey with smoke by morning and nobody was cold.'],
      ['empty', 'Lay a place for whoever is not here', 'Someone says a name. The cup stays full until dawn.']],
    o2: [
      'The carters have saved the news for you and are quarrelling over who tells it.',
      'There is wood stacked already, with a chalk mark that may mean it is meant for you to burn.',
      'The extra cup is out before you arrive.'],
    c2: [['song', 'Ask for a road song', 'It has thirty verses and a mule. You are there for all of the mule.'],
      ['mend', 'Mend harness while they talk', 'Four straps and a collar. You are paid in opinions.'],
      ['road', 'Walk out and look at the road in the dark', 'It goes on both ways without any trouble at all. Joss comes and stands by you.']],
    o3: [
      'The mule song has gained a verse about this hearth.',
      'They have brought you their worst straps. You are becoming known.',
      'Two of them are already outside, looking at the road, self-consciously.'],
    c3: [['news', 'Tell them the town’s news for once', 'Theirs was better, but they are polite about it.'],
      ['fire', 'Let the youngest carter tend the fire', 'It goes out once. Nobody mentions it while it can be heard.'],
      ['empty', 'Ask who the cup is for this year', 'A long pause, and then three names.']],
    o4: [
      'The carters now expect town news, and someone is writing it down to sell at the next halt.',
      'The youngest keeps the fire like a treasure and will let nobody near.',
      'There are three cups beside the hearth and a little speech about them.'],
    c4: [['news', 'Settle in for the news', 'Most of it is old. You do not stop them.'],
      ['fire', 'Put the last log on', 'It was saved for you. That is the custom now, apparently.'],
      ['empty', 'Fill the empty cup', 'No one speaks until you have set down the jug.']],
    later: [
      'Snow, and only two carters got through. They make enough noise for ten.',
      'Joss has brought an apprentice who is very suspicious of the whole thing.',
      'The hearth has been rebuilt over the summer and everyone is pretending the old one was better.'] }),

  custom({ key: 'pies', title: 'Pie evening', lead: 'Pies are coming out for the winter evening', mark: 'hollow_log', season: 'winter', who: H }, ['feed', 'sell', 'both'], {
    open: [
      'A year since the hungry winter. Pell has baked for the whole street and will not hear a word about paying. People have brought flour instead, to get round her.',
      'Pell has set up with her tin box by the log. The price is chalked up, the same as last winter, and crossed beneath is a smaller one she thinks nobody saw.',
      'Widow and cook have carried one tray between them the whole way here, arguing about salt, and neither will let go to set it down.'],
    before: [
      'Pell bakes for the whole street and takes no money. It began in a hungry winter before your time, when someone went door to door for flour.',
      'Pell chalks up her price by the log. She is still trading, she says, because the one before you kept her oven lit.',
      'Widow and cook carry one tray between them, arguing about salt. Somebody before you sat them at one table.'],
    c1: [['serve', 'Take a tray round the lame and the old', 'Every door wants you to stay. You come back an hour late with an empty tray and a cabbage.'],
      ['contest', 'Propose judging the best filling', 'It is nearly a feud by the second round. You declare a tie and leave quickly.'],
      ['tales', 'Get the old ones telling about lean years', 'The young eat slower as it goes on.']],
    o2: [
      'This year the doors are open before you knock.',
      'Three entries are already waiting on the log, with their owners standing by them.',
      'The stool by the fire has been left for the oldest teller, who is making an entrance.'],
    c2: [['jar', 'Set a jar for a lean-year store', 'It fills with coppers and one button. Hollis takes charge of it.'],
      ['children', 'Let the children make their own crusts', 'They are inedible and they are all eaten.'],
      ['moon', 'Take it out under the sky', 'Cold pies, enormous stars, and nobody willing to be first to go in.']],
    o3: [
      'The lean-year jar has a label now, and a second jar.',
      'The children’s crusts are expected. One is shaped like the Reeve.',
      'It is colder than last year and they are all outside already.'],
    c3: [['serve', 'Send the young ones round with the trays', 'They return with more than they took, and crumbs.'],
      ['contest', 'Judge it at last, honestly', 'You name a winner. It is the right one. It does not help you.'],
      ['tales', 'Tell the hungry winter yourself', 'You tell it plainly. Pell corrects the price of flour.']],
    o4: [
      'The trays go round without anyone being asked now.',
      'Last year’s winner has a ribbon. The others have long memories.',
      'Someone asks to hear the hungry winter again, and then corrects you from it.'],
    c4: [['serve', 'Carry the last tray', 'To the far house, where the lamp is lit for it.'],
      ['contest', 'Call it a tie for ever', 'Cheers, mostly of relief.'],
      ['tales', 'Ask who remembers it', 'Fewer hands than you expected. You are glad of the custom.']],
    later: [
      'The oven has been rebuilt, and there is doubt whether the new one has the knack.',
      'A traveller has asked what the occasion is and received five answers.',
      'Pell has announced that this is her last year, in the same words as the last two times.'] }),

  custom({ key: 'friend', title: 'Dye day', lead: 'Nan is hanging the summer cloth on the willow bank', mark: 'willow_bank', season: 'summer', who: W }, ['here', 'buy', 'wren'], {
    open: [
      'Lines of wet cloth run from willow to willow. Downwind, as arranged, though the wind has not been told.',
      'Nan has kept the first colour you ever bought of hers, a strip tied to the line where the others can see it.',
      'Wren and Nan are both bent over one pot, each with a spoon, each sure the other will spoil it.'],
    before: [
      'Cloth hangs from willow to willow. The one before you found Nan this spot, and Nan points out how well downwind it is.',
      'A faded strip is tied at the head of the line. “First I ever sold,” says Nan. “To the one before you.”',
      'Wren and a dyer called Nan share one pot. It was somebody before you who sent the one to the other.'],
    c1: [['hang', 'Help hang the cloth', 'Your hands are purple for eight days.'],
      ['colour', 'Ask for a new colour', 'She tries for green and gets something like a bruised pear. It sells.'],
      ['show', 'Bring people to look', 'A crowd on the bank, holding noses politely.']],
    o2: [
      'A peg bag has been set aside with a strip of your purple on it.',
      'There is a shelf of failed colours, labelled, and she is rather proud of it.',
      'People come now without being brought.'],
    c2: [['teach', 'Send a child to learn the lines', 'The child learns mostly how far blue can travel.'],
      ['peter', 'Ask after Peter', 'He made the new drying frame. She says so twice.'],
      ['rain', 'Watch the sky for her', 'You call it in time. Nearly everything is saved.']],
    o3: [
      'The child has come back a second summer and has opinions about mordants.',
      'Peter is here, holding one end of a sheet and saying nothing, contentedly.',
      'She now asks you about the weather as if you controlled it.'],
    c3: [['hang', 'Hang the last length with her', 'Neither of you says anything about how long it has been.'],
      ['colour', 'Name the year’s colour', 'You say the first thing you think of. It sticks, unfortunately.'],
      ['show', 'Take a bolt to show up the road', 'Two orders and a question about the smell.']],
    o4: [
      'The last line is left empty until you come.',
      'Last year’s name is painted on the vat. She intends you to do better.',
      'The orders from up the road have doubled, and so has the washing.'],
    c4: [['hang', 'Take up the pegs', 'You remember the order without being told.'],
      ['colour', 'Say leave this one undyed', 'She considers a plain white sheet among all that. It looks extraordinary.'],
      ['show', 'Just walk along and look', 'Every summer she has had is hanging somewhere in it.']],
    later: [
      'The river was high in spring and the whole works has moved up the bank.',
      'Nan is teaching two pupils and shouting at both with real enjoyment.',
      'A merchant wants to take the colour to the city. Nan is being very slow to answer.'] }),

  custom({ key: 'cures', title: 'Physic morning', lead: 'Wren and Aldous are setting out the spring physic', mark: 'stone_west', season: 'spring', who: W }, ['nurse', 'work', 'coin'], {
    open: [
      'Aldous stands by Wren’s jars with a pen, writing on each exactly what is in it, and wincing.',
      'Aldous has a stall, a licence of Hollis’s devising and nothing to sell but the truth. He is finding it slow.',
      'No Aldous, only a packet of seed with a downriver mark and bad handwriting. Wren is sowing it by the stone.'],
    before: [
      'A careful man labels Wren’s jars. “The one before you carried me to her door,” says Aldous.',
      'Aldous keeps a very honest stall. Someone before you spoke for him, and he mentions it to every customer.',
      'Wren is sowing seed by the stone. “From a quack,” she says. “Somebody before you gave him his road fare.”'],
    c1: [['queue', 'Keep the queue in order', 'Knees first, then coughs, then everything Odo has.'],
      ['gather', 'Gather what is running short', 'You come back with nearly all the right leaves.'],
      ['taste', 'Taste the tonic before anyone buys', 'It is honest. It tastes like it.']],
    o2: [
      'The queue forms itself by ailment this year and there is a dispute about where elbows go.',
      'Wren has left you a basket and a drawing of the leaf you got wrong.',
      'A cup is waiting with your name on it.'],
    c2: [['book', 'Start a book of what works', 'Page one has a remedy and two arguments.'],
      ['garden', 'Dig a new bed by the stone', 'Stones, mostly, and then good black earth.'],
      ['visit', 'Carry physic to those who stayed home', 'The last one did not need medicine, only the visit.']],
    o3: [
      'The book has swelled and has a second author, who disagrees in the margins.',
      'The bed you dug is green already.',
      'Those who stayed home have put chairs out.'],
    c3: [['queue', 'Let a young one run the queue', 'Firmness beyond their years.'],
      ['gather', 'Show them the right leaf', 'You show them the wrong one first, to be memorable.'],
      ['taste', 'Ask Wren to taste for a change', 'She pulls a face nobody has seen before.']],
    o4: [
      'The young queue-keeper has made tokens.',
      'Your pupil is showing someone else, and getting it right.',
      'Wren tastes first now, and pulls the face, by request.'],
    c4: [['queue', 'Take the end of the line', 'Someone insists you go first. You decline for a long time.'],
      ['gather', 'Bring the first willow', 'It is what one brings. It was not, once.'],
      ['taste', 'Drink the year’s tonic', 'You feel exactly the same, and say so.']],
    later: [
      'A travelling seller has set up across the path with coloured water, and is receiving a long, patient visit.',
      'It is pouring, and physic morning is held in the mill, among sacks, sneezing.',
      'Wren is slower with the jars this year and pretends she is being thorough.'] }),

  custom({ key: 'eyes', title: 'Herons’ count', lead: 'Old Bramble wants the herons counted', mark: 'heron_reeds', season: 'summer', who: B }, ['tell', 'better', 'quiet'], {
    open: [
      '“Well?” says Bramble. He has turned his whole face to the reeds and is waiting to be told, exactly.',
      '“How many?” says Bramble, and then, “Think before you answer. I have grown fond of two.”',
      'Bramble holds up a hand before you can speak. “Listen first,” he says. “Then you can tell me I am wrong.”'],
    before: [
      '“The one before you told me just what was there,” says Bramble. “See that you do.”',
      '“Your teacher saw two herons for me,” says Bramble. “I hope you are not going to be careless with the second.”',
      '“Sit,” says Bramble. “The one before you learned to hush. You may as well start now.”'],
    c1: [['count', 'Count them one by one, aloud', 'One, and a second that is a stick. He accepts the stick as an honest error.'],
      ['wade', 'Wade out to make sure', 'Every bird leaves. You report this soaked.'],
      ['goats', 'Ask what the goats think', 'He considers it seriously. The goats are against herons.']],
    o2: [
      '“Aloud,” he says. “Like last year. Slower.”',
      '“You are not to go in,” says Bramble. “They have only just forgiven us.”',
      '“I have brought the old nanny,” he says, “so we may have her opinion directly.”'],
    c2: [['nest', 'Look for a nest', 'There is one. You describe it for a long time and he does not interrupt.'],
      ['stories', 'Ask what the reeds were like when he could see', 'Taller, he says. Everything was. He talks until dusk.'],
      ['hand', 'Put his hand to the reeds', 'He runs one down its length. “Yellow at the foot,” he says, and is right.']],
    o3: [
      '“Any young this year?” He has been wondering since winter.',
      'He has more to say about the old reeds and has plainly been rehearsing.',
      'He walks to the water’s edge ahead of you, hand out.'],
    c3: [['count', 'Teach a child to do the counting', 'The child invents a crane. Bramble is delighted to be lied to so badly.'],
      ['wade', 'Cut him a reed to take home', 'It stands in a jug by his door till autumn.'],
      ['goats', 'Say nothing for a long while', 'He says it first: “Good, isn’t it.”']],
    o4: [
      'The child has come to count again, and has brought a second child to disagree.',
      'Last year’s reed is still in the jug, brown and much handled.',
      'He does not ask anything. He pats the ground beside him.'],
    c4: [['count', 'Give the count', 'He repeats the number to himself, to keep it.'],
      ['wade', 'Pick him a flag flower', '“Yellow,” he says, before you have said.'],
      ['goats', 'Sit until the light goes', 'You tell him when it does. He knew.']],
    later: [
      'Mist. Neither of you can see a thing, which he finds extremely funny.',
      'The herons have moved along the bank and he insists on being walked there.',
      'He has brought his own stool this year and admits nothing.'] }),

  custom({ key: 'dog', title: 'Bucket day', lead: 'The mill is remembering the night of the fire', mark: 'mill_wall', season: 'autumn', who: O }, ['up', 'wake', 'drown'], {
    open: [
      'Odo has laid a bone on the best sack and is standing back from it formally. The yellow dog watches him, then you.',
      'The whole street has turned out with buckets, in daylight and dressed, which everyone agrees is less fun.',
      'Odo opens the sluice an inch and lets it run over the old trough, to see that it still will. The dog barks at the water.'],
    before: [
      'Odo puts a bone on the best sack. “She barked,” he says, “and somebody before you went up those stairs.”',
      'The street turns out with buckets. It has done so since a night before your time, when someone woke them all.',
      'Odo tries the old sluice. “The one before you thought of it,” he says. “I had forgotten it was there.”'],
    c1: [['buckets', 'Run a bucket line for practice', 'It ends in a water fight. The line was excellent up to then.'],
      ['dog', 'Brush the dog for the occasion', 'She bears it with the face of a martyr and keeps the brush.'],
      ['lamps', 'Go round checking the lamps', 'Two cracked ones and one in a hayloft. You are not thanked by the owner of the hayloft.']],
    o2: [
      'Buckets have been set out in two teams. There is a score from last year, disputed.',
      'The brush is waiting. So is the dog, under the table.',
      'The hayloft has a new lantern hook, pointedly far from the hay.'],
    c2: [['children', 'Give the children the small buckets', 'Most of the water reaches someone.'],
      ['supper', 'Make it end in soup', 'There is soup. Attendance next year is assured.'],
      ['stairs', 'Climb the old stairs and look', 'The black mark is still on the beam. Odo has never let anyone scrub it.']],
    o3: [
      'The small buckets have been waiting by the door since breakfast.',
      'People have brought bowls.',
      'Odo asks, offhand, whether you are going up to look.'],
    c3: [['buckets', 'Let someone else call the line', 'A voice like a goose. It works.'],
      ['dog', 'Find a pup of hers a place', 'Yellow, all ribs and confidence. The inn takes it.'],
      ['lamps', 'Hand the lamp round to someone young', 'She checks them all twice and reports three of her own family.']],
    o4: [
      'The goose voice has been appointed for life.',
      'There are three yellow dogs on the step and Odo denies the arithmetic.',
      'The young lamp-warden has a list and is feared.'],
    c4: [['buckets', 'Stand in the line', 'Somewhere in the middle, where nobody notices. Water goes by.'],
      ['dog', 'Sit with the old dog', 'Her muzzle is white. She leans.'],
      ['lamps', 'Light the one lamp and watch it', 'A small flame, well looked after.']],
    later: [
      'A wet year, and the drill is held indoors with cups, which Odo considers a disgrace.',
      'Someone proposes dropping it. There is a silence, and then buckets.',
      'A real smoking chimney down the lane, halfway through. The line has never moved so well.'] }),

  custom({ key: 'field', title: 'First furrow', lead: 'The autumn ploughing starts at the field by the west stone', mark: 'stone_west', season: 'autumn', who: H }, ['ilse', 'city', 'common'], {
    open: [
      'Ilse is ploughing what was Crake’s. He stands at the headland telling her she is crooked, and counting her last payment twice.',
      'The new owner has not come. The gate is locked, and the neighbours are ploughing up to it with great precision.',
      'The first furrow on common ground. Nobody can agree who makes it, so eight people have hold of the plough.'],
    before: [
      'Ilse ploughs Crake’s old field while he finds fault. It was someone before you who told him to sell to her.',
      'A locked gate, and neighbours ploughing up to it. Crake sold high on the advice of the one before you.',
      'Eight people hold one plough on common ground. It was bought for the town before your time.'],
    c1: [['lead', 'Lead the ox', 'The ox has views. You arrive at most of the same places.'],
      ['stones', 'Walk behind picking up stones', 'A cartload, and one old coin, which goes in the town box.'],
      ['dinner', 'See that dinner comes to the field', 'Bread and onions on an upturned basket. Nothing tastes better.']],
    o2: [
      'The ox remembers you, and not fondly.',
      'They have left a corner unpicked, in case you feel traditional.',
      'By noon everyone is looking up the path.'],
    c2: [['hedge', 'Lay the hedge while they plough', 'It will be a good hedge in four years.'],
      ['path', 'Keep the old path open across it', 'You walk it up and down until it is plainly a path.'],
      ['seed', 'Save seed with them', 'Beans by the handful into a crock, and a mark for the year.']],
    o3: [
      'The hedge has taken, except where someone’s goat took it.',
      'The path is as you left it, and there is a second set of feet in it.',
      'The crock is brought out and opened with some ceremony.'],
    c3: [['lead', 'Put a young one behind the plough', 'A furrow like a question mark. It is left in.'],
      ['stones', 'Start a wall with the stones', 'Knee high by evening. Somebody will finish it.'],
      ['dinner', 'Ask those who do not farm to the dinner', 'They arrive in good shoes and leave without them.']],
    o4: [
      'The young ploughman’s line has improved to merely wandering.',
      'The wall is waist high and nobody will say who has been building it at night.',
      'The town folk have bought boots.'],
    c4: [['lead', 'Take the plough once round', 'It comes back to the hands easily enough.'],
      ['stones', 'Add your stone to the wall', 'It fits. Somebody left the gap.'],
      ['dinner', 'Sit on the headland and eat', 'The field turns brown in front of you, strip by strip.']],
    later: [
      'Frost came early and the ground rings. They are attempting it regardless.',
      'A new ox. It is being introduced to everyone with more patience than it shows.',
      'Someone has found the old boundary stone and reopened a quarrel three generations deep, with obvious pleasure.'] }),

  custom({ key: 'water', title: 'Sounding the river', lead: 'The town is measuring its river after the thaw', mark: 'heron_reeds', season: 'spring', who: H }, ['mill', 'maps', 'road'], {
    open: [
      'Sowerby wades out with the knotted cord, carrying no notebook. He is stronger than he was and still hates cold water.',
      'Sowerby’s map is unrolled on a barrel and this year’s depth is being pencilled beside last year’s.',
      'Nobody has seen Sowerby, but Hollis has kept a knotted cord, and is holding it as though it might bite.'],
    before: [
      'A thin man wades out with a knotted cord. “Somebody before you sent me to carry sacks,” says Sowerby. “This is a holiday.”',
      'The town’s water map is unrolled on a barrel. It was drawn at the asking of one before you.',
      'Hollis holds a knotted cord. “A pleasant man left it,” she says, “and the one before you showed him the road.”'],
    c1: [['cord', 'Take the far end of the cord', 'Waist deep and perfectly numb. The figure is written down.'],
      ['marks', 'Cut a flood mark on the post', 'Deep and clear, with the year beside it.'],
      ['fish', 'Report on the fish', 'More than last year. This goes in, too, at your insistence.']],
    o2: [
      'The far end is being held out to you before you arrive.',
      'Last year’s notch is high and dry, and causing talk.',
      'Someone has brought a net, for accuracy.'],
    c2: [['weir', 'Clear the old weir', 'Branches, a boot and a very surprised eel.'],
      ['record', 'Set the figures in the town book', 'Two columns. The next pleasant buyer will have to argue with both.'],
      ['share', 'Ask the downriver village to come and see', 'They send one suspicious man, who stays for supper.']],
    o3: [
      'The weir is clearer than anyone can remember.',
      'The columns run to a second page.',
      'The suspicious man is back, with four others.'],
    c3: [['cord', 'Give the cord to someone young', 'She ties an extra knot to be safe. Every figure is wrong until noon.'],
      ['marks', 'Show a child the old marks', 'She finds one higher than her head and looks at the river differently.'],
      ['fish', 'Count fish with the downriver lot', 'You agree a number. It may be the first thing the two places ever agreed.']],
    o4: [
      'The knot has been kept. They subtract it.',
      'The child is now telling visitors about the high water as though she was there.',
      'Both villages have turned up with their own figures.'],
    c4: [['cord', 'Wade in once more', 'Colder than ever. You pretend otherwise.'],
      ['marks', 'Touch the oldest notch', 'Whoever cut it is not remembered. The height is.'],
      ['fish', 'Watch the water a while', 'It goes by, unbought.']],
    later: [
      'A high, brown river this year. The sounding is done from the bank with a stone on a string.',
      'A man from far downriver has arrived with a very fine cord and is being watched closely.',
      'The book is nearly full and there is a solemn discussion about buying another.'] }),
];
