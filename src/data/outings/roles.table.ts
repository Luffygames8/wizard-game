/**
 * What a settled adult is asked to do. From the mid-thirties, a hero the town knows is brought a matter to decide every other season ("cases"; some come back
 * according to how they were decided), and may see public works through that stay on the map (`scenery:work_<id>_<pick>`) and are remembered.
 * Nothing is timed out: a case waits until it is heard, a work waits at whatever stage it has reached.
 */
export const ROLE_AGE = 33;
export type Who = 'hl_reeve_hollis' | 'hl_miller_odo' | 'hl_herbalist_wren' | 'hl_tamer_bramble';
const H = 'hl_reeve_hollis', O = 'hl_miller_odo', W = 'hl_herbalist_wren', B = 'hl_tamer_bramble';
export interface Ruling { id: string; say: string; reply: string; rel?: Partial<Record<Who, number>>; gold?: number }
export interface Case { id: string; by: Who; title: string; text: string; after?: readonly [string, string]; choices: readonly Ruling[] }
const r = (id: string, say: string, reply: string, rel?: Ruling['rel'], gold?: number): Ruling => ({ id, say, reply, ...(rel ? { rel } : {}), ...(gold ? { gold } : {}) });

export const CASES: readonly Case[] = [
  { id: 'boundary', by: H, title: 'Two paces of ground', text: 'Two families want the same two paces of ground, and have done for a generation. Both have asked for you by name, each certain you are on their side.', choices: [
    r('halve', 'Split it down the middle', 'Neither is pleased. Both are, visibly, relieved.', { [H]: 3 }),
    r('old', 'Find the oldest stone and keep to it', 'It takes a morning with a spade. The loser shakes your hand, which nobody expected.', { [H]: 4 }),
    r('share', 'Let neither own it: a bench goes there', 'They argue about who sits first. It is a far better argument.', { [O]: 3, [W]: 2 }) ] },
  { id: 'stranger', by: H, title: 'A man at the mill', text: 'A stranger has been sleeping at the mill for nine nights. He mends things and asks for nothing, and Odo’s neighbours want him gone.', choices: [
    r('stay', 'He stays, on a month’s trial', 'He nods and mends the neighbour’s gate, unasked, which is either kindness or strategy.', { [O]: 4 }),
    r('ask', 'Hear who he is first', 'A drowned farm, two valleys over. It is a short story and he does not tell it twice.', { [W]: 4 }),
    r('go', 'Give him bread and the road', 'He goes politely. The gate he mended holds, which is the worst part.', { [H]: 2, [O]: -2 }) ] },
  { id: 'stranger_stay', by: O, title: 'The man from the mill, again', after: ['stranger', 'stay'], text: 'The month is long over and he is still here, and has been offered work in Aldermere. Odo wants you to make him stay.', choices: [
    r('bless', 'Send him off with a good word', 'He writes, twice a year, about carpentry. Odo reads it aloud and pretends it is boring.', { [O]: 2, [H]: 2 }),
    r('offer', 'Have the town find him a plot', 'It takes three families and a great deal of timber. He cries on the timber.', { [O]: 5 }, -20),
    r('leave', 'Tell Odo to ask him himself', 'Odo turns purple, then asks. The answer is yes before the question is done.', { [O]: 4 }) ] },
  { id: 'goat', by: B, title: 'A goat in the sage', text: 'One of Bramble’s goats has eaten half of Wren’s drying year. Wren wants the goat. Bramble would sooner give up a finger.', choices: [
    r('pay', 'Bramble pays in milk until it is settled', 'It is a great deal of milk. Wren discovers she likes cheese.', { [W]: 3, [B]: 1 }),
    r('work', 'Bramble and the goat help replant', 'The goat is tied up and watches, looking as though it is taking notes.', { [B]: 3, [W]: 2 }),
    r('fence', 'Both owe half of a proper fence', 'They build it together and disagree about every post. It is an excellent fence.', { [B]: 2, [W]: 2 }) ] },
  { id: 'apprentice', by: W, title: 'A girl who will not go home', text: 'A girl of twelve has slept three nights in Wren’s drying shed. Her mother says she is needed on the farm. The girl says nothing at all.', choices: [
    r('both', 'Mornings at the farm, afternoons here', 'The mother counts the hours on her fingers, and agrees to the third finger.', { [W]: 4 }),
    r('mother', 'She goes home until she is older', 'Wren gives her a pot to grow something in. She takes it without looking at you.', { [H]: 3 }),
    r('ask', 'Ask the girl, alone', 'It takes an hour of silence. “I like that it is quiet.” That is all of it, and it is enough.', { [W]: 5 }) ] },
  { id: 'debt', by: H, title: 'A debt nobody can pay', text: 'The baker owes a carter more than the ovens are worth. The carter is within his rights, and says so, often.', choices: [
    r('slow', 'Rule it paid over five years', 'The carter grumbles and then buys a loaf, which is a beginning.', { [H]: 3 }),
    r('pool', 'Ask the town to cover it', 'Coins in a crock by the well, and nobody counts who put in.', { [H]: 2, [O]: 3 }, -25),
    r('law', 'The carter takes what he is owed', 'The ovens go on a cart. The town eats poor bread for a year and remembers whose ruling it was.', { [H]: 1, [O]: -4 }) ] },
  { id: 'debt_pool', by: O, title: 'The crock by the well', after: ['debt', 'pool'], text: 'There is still money in the crock, and no one to give it to. Nobody will take it back, and Odo has views.', choices: [
    r('keep', 'Keep it there for the next one', 'It is used twice before winter. Nobody says by whom.', { [H]: 5 }),
    r('feast', 'A midwinter supper for everyone', 'The baker refuses to charge for the bread and has to be sat on.', { [O]: 5, [W]: 2 }),
    r('school', 'Slates and chalk', 'The children are ungrateful in the best possible way.', { [W]: 4 }) ] },
  { id: 'bees', by: W, title: 'The bees are in the chapel', text: 'A swarm has taken the chapel wall. Wren wants the honey, the priest wants the wall, and the bees want neither of them.', choices: [
    r('move', 'Move them at dusk, with smoke', 'You get stung four times and the queen comes quietly on the fifth.', { [W]: 4 }),
    r('leave', 'They stay; use the other door', 'The congregation becomes the most punctual in the district.', { [B]: 3 }),
    r('winter', 'Wait for the cold', 'It is a long summer of humming sermons. Nobody sleeps through one.', { [W]: 2, [H]: 2 }) ] },
  { id: 'river_right', by: O, title: 'Who may fish below the wheel', text: 'A family has fished below the wheel since before anyone wrote anything. The new rule says the water is let. Odo holds the lease and is ashamed of it.', choices: [
    r('custom', 'Old custom beats new paper', 'Odo tears nothing up, but writes a line in the margin that does the same work.', { [O]: 3, [H]: 2 }),
    r('share', 'They fish; he takes a fish a week', 'The fish is always the smallest. Odo eats it with enormous dignity.', { [O]: 4 }),
    r('lease', 'A lease is a lease', 'They stop coming. The water below the wheel looks very quiet.', { [O]: -2, [H]: 3 }) ] },
  { id: 'fire', by: H, title: 'After the rick fire', text: 'A boy set fire to a rick, nearly by accident. The owner wants him sent to Aldermere. His grandmother is sitting on your step.', choices: [
    r('work', 'He works the winter for the owner', 'By spring the owner is teaching him hedging and denying it.', { [H]: 4 }),
    r('mercy', 'A warning, and the grandmother answers for him', 'She takes him by the ear the whole way home, for form’s sake.', { [W]: 3, [B]: 2 }),
    r('send', 'Aldermere decides', 'It is the proper thing. The step is empty in the morning, and so is the house, for a while.', { [H]: 2, [W]: -3 }) ] },
  { id: 'fire_work', by: B, title: 'The boy who burned the rick', after: ['fire', 'work'], text: 'A year on, he wants to be your man for whatever you do. He is good with beasts and bad with being told no. Bramble thinks you should say yes.', choices: [
    r('take', 'Take him on properly', 'He turns up at dawn, every dawn, long after it stops being necessary.', { [B]: 4 }),
    r('bramble', 'Send him to Bramble instead', 'Bramble grunts, which from Bramble is a contract.', { [B]: 5 }),
    r('free', 'Tell him he owes nobody now', 'He thinks about that for a week, then stays anyway, on his own terms.', { [H]: 3 }) ] },
  { id: 'name', by: H, title: 'The name of the square', text: 'The town wants to name the square. There are four candidates, one of them a dead mule. You have the casting word.', choices: [
    r('founder', 'Whoever came first', 'Nobody can remember, so it is “First’s Square”, which pleases historians.', { [H]: 4 }),
    r('mule', 'The mule', 'The mule carried the chapel bell up the hill. It is unanswerable, and it wins.', { [O]: 5 }),
    r('none', 'Leave it “the square”', 'A year of plans, and people go on saying “by the well”.', { [W]: 2 }) ] },
  { id: 'healer', by: W, title: 'A healer from the city', text: 'A trained healer wants to set up here, with a brass sign and prices. Wren says nothing at all, which is how you know.', choices: [
    r('welcome', 'Room for two: tell her to come', 'Wren is cold to her for a month and then lends her a pestle.', { [H]: 3, [W]: -2 }),
    r('terms', 'She comes if she takes a pupil from here', 'The sign goes up. So, a little later, does a second, smaller name on it.', { [W]: 3, [H]: 2 }),
    r('wren', 'The town has its healer', 'Wren says you were a fool to do it, and brings you soup for a week.', { [W]: 6, [H]: -2 }) ] },
  { id: 'soldiers', by: H, title: 'Soldiers want the barn', text: 'A column needs quarters for ten days and offers a note for payment, signed by someone who may exist.', choices: [
    r('give', 'Quarter them, keep the note', 'The barn survives. Several hearts do not.', { [H]: 2 }),
    r('coin', 'Quarter them for coin down only', 'The captain looks at you a long while, and pays half, in real money.', { [O]: 3 }, 15),
    r('field', 'The south field and blankets', 'They are cheerful about it and take only one goose.', { [B]: 3, [H]: 1 }) ] },
  { id: 'elder', by: W, title: 'Old Tamsin’s house', text: 'A house stands empty with its things still in it. Two nephews have arrived with a handcart and no grief.', choices: [
    r('list', 'List everything before anyone touches it', 'A drawer holds forty years of letters. The nephews lose interest at drawer two.', { [W]: 4 }),
    r('law', 'Kin is kin', 'They strip it in a morning. A neighbour rescues a cat.', { [H]: 2 }),
    r('house', 'The house goes to who nursed her', 'The nephews shout. The neighbour stands in the doorway and does not.', { [W]: 5, [O]: 2 }) ] },
  { id: 'well', by: O, title: 'The well tastes of iron', text: 'The well has turned. Odo swears it is the new tanpit, the tanner swears at Odo.', choices: [
    r('move', 'The tanpit moves downstream', 'The tanner moves it one village’s worth and charges you in sighs.', { [O]: 4, [W]: 3 }),
    r('dig', 'Dig the well deeper', 'Four days of mud, then clean water, and a coin nobody recognises.', { [H]: 3 }),
    r('wait', 'Test it for a season first', 'Wren tests it every week. It is the tanpit. She writes it down very neatly.', { [W]: 4 }) ] },
  { id: 'voice', by: H, title: 'Who speaks for Millbrook', text: 'Aldermere asks for one voice from each town on the new road toll. The others look at you.', choices: [
    r('go', 'Go, and argue it down', 'Twelve days, one concession, and your name spoken correctly by a clerk at last.', { [H]: 5, [O]: 3 }),
    r('send', 'Send a letter, well argued', 'It is read. A small exemption for carts of flour appears. Odo claims it.', { [O]: 4 }),
    r('hazel', 'Send someone younger, and prepare them', 'They come back pale, with less than they asked and more than anyone got.', { [H]: 4, [W]: 2 }) ] },
];

export interface Work { id: string; title: string; ask: string; plan: readonly (readonly [string, string, string])[]; build: string; open: string; said: string }
/** how the work gets done, the same for every work: money, your own hands, or the neighbours */
export const HOW = [
  ['coin', 'Pay for the labour', 'It goes up fast and straight, by people who know what they are doing.'],
  ['hands', 'Build it yourself, mostly', 'It takes the whole season and you have never ached so usefully.'],
  ['folk', 'Call the neighbours out', 'Half come. The half that do bring food, and opinions.'],
] as const;
export const WORKS: readonly Work[] = [
  { id: 'bridge', title: 'A second way over the river', ask: 'The one bridge floods every spring and half the town is cut off from its own fields. Something ought to be done, and people look at you when they say it.', build: 'The materials are on the bank and the water is low.', open: 'It stands, downstream past the bend, out of sight of the square. Somebody has to cross it first.', said: 'crossing', plan: [
    ['stone', 'A low stone span', 'It will outlast all of you and takes a summer.'], ['rope', 'A rope and plank walk', 'Quick and cheap, and frightening in a wind, which the children regard as a feature.'], ['ferry', 'A flat ferry on a line', 'Somebody will have to tend it, and that is a living for somebody.']] },
  { id: 'school', title: 'Room to learn', ask: 'Sixteen children in a room built for eight. The teacher has started holding classes under the eaves, in all weathers.', build: 'Timber has come, and it is the good kind.', open: 'The first morning. The teacher hovers, unable to choose where to stand.', said: 'schoolroom', plan: [
    ['room', 'A second room', 'Quiet for the older ones, at last.'], ['shelf', 'A small library', 'Forty books and one argument about which come first.'], ['yard', 'A covered yard', 'Most of what children learn is not learned sitting down.']] },
  { id: 'well', title: 'Water that stays sweet', ask: 'The summer was dry and the well went to mud. Three households are carrying water from the river, and the river is not for drinking.', build: 'The diggers have marked the ground.', open: 'The first bucket comes up clear.', said: 'well', plan: [
    ['deep', 'One deep well in the square', 'Clear, cold, and always a queue, which is where the news happens.'], ['cistern', 'A rain cistern by the mill', 'Nobody has to carry far, if it rains.'], ['pipe', 'A wooden pipe from the spring', 'Water at two doors, and every neighbour wanting a third.']] },
  { id: 'orchard', title: 'The old orchard again', ask: 'The orchard by the old road has gone to bramble. It fed the town once, when anyone tended it.', build: 'The ground is cleared. Now what goes in it.', open: 'The first spring with blossom that is yours.', said: 'orchard', plan: [
    ['apple', 'Apples for everyone', 'A tree to a household, named on a slate.'], ['herb', 'Beds of healing herbs', 'Wren will be insufferable and grateful, in that order.'], ['wild', 'Leave half wild', 'Bramble says the beasts were here first. This once nobody argues.']] },
  { id: 'hall', title: 'A roof for meeting', ask: 'Every matter the town decides is decided standing in the rain, by whoever can stand longest. That is usually the same four people.', build: 'The sills are laid.', open: 'The last peg is in and the first meeting is called.', said: 'hall', plan: [
    ['hall', 'A hall with a hearth', 'Up the back lane, out of the wind. Everyone comes, and some come to get warm and accidentally govern.'], ['porch', 'An open porch by the well', 'Anyone passing can hear, and does, and says so.'], ['shed', 'A barn that is a hall on odd days', 'It smells of hay and gets more done than it should.']] },
];
