/**
 * Yearly town customs (systems/outings/custom.ts): what a finished matter goes on being. Each comes round in one season. The first opening is told by how the
 * matter ended; each later one by what was chosen the year before. After the fourth it comes round only every third year. No gold, no items: goodwill only.
 */
import { MORE } from './custom.more';

export interface CustomChoice { id: string; say: string; reply: string; rel: number }
export interface CustomYear { openings: Record<string, string>; /** first year only, for someone who took over: the ending was the predecessor's doing (D21) */ before?: Record<string, string>; choices: readonly CustomChoice[] }
export interface Custom { key: string; title: string; lead: string; mark: string; season: 'spring' | 'summer' | 'autumn' | 'winter'; who: string; map?: string;
  /** three openings for the fifth to seventh times, so the early ones are not heard again at once */
  later?: readonly [string, string, string]; years: readonly [CustomYear, CustomYear, CustomYear, CustomYear] }

const H = 'hl_reeve_hollis', W = 'hl_herbalist_wren';
const c = (id: string, say: string, reply: string, rel = 2): CustomChoice => ({ id, say, reply, rel });

const FIRST: readonly Custom[] = [
  { key: 'bridge', title: 'Bridge day', lead: 'The town is gathering at the bridge', mark: 'bridge_shallows', season: 'autumn', who: H, later: ['The river froze round the piles and the whole day is spent arguing about ice.', 'A cart has broken down in the middle, so the custom is being observed around it.', 'Someone proposes widening the bridge. Every face turns to see what you will say.'], years: [
    { openings: {
        toll: 'The first count of the toll box. Hollis has tipped it out on a sack and is making piles. There is a button, two foreign coins and rather more than she expected.',
        free: 'A year of everyone crossing for nothing, and the middle boards have a hollow you could keep soup in. Hollis has brought a hammer and is looking for someone to hold the nails.',
        name: 'A year since the naming. Someone has tied dried flowers to the post, and the old woman is standing by them as if on duty.' },
      before: {
        toll: 'The toll box is being counted. The one before you set it up, and Hollis tips it out on a sack without needing to explain that to anyone here.',
        free: 'The bridge is free, as it was left to the town, and the middle boards have worn a hollow. Hollis holds out the nails to whoever is nearest. Today that is you.',
        name: 'Dried flowers are tied to the post. The bridge was named before your time, and an old woman tells you who for, in case nobody has.',
      },
      choices: [
        c('boards', 'Get down and see to the boards', 'Two rotten pegs and a nest. You replace the pegs and leave the nest.'),
        c('supper', 'Say it deserves a supper on the planks', 'Trestles the length of the bridge. A cart has to wait until the pudding is finished.'),
        c('children', 'Let the small ones run it end to end', 'They do it nine times. It is declared, by them, a tradition.') ] },
    { openings: {
        boards: 'The pegs you set have held. Hollis now expects this of you, and has left the worst plank for last with a certain ceremony.',
        supper: 'They remembered the supper before they remembered the date. There are already trestles, and an argument about who brings bread.',
        children: 'The children have come back to run it, taller, and one of them considers herself too old and is running it anyway.' },
      choices: [
        c('teach', 'Show one of the children how a peg is set', 'He splits three and seats the fourth, and will not let anyone step on it until evening.'),
        c('story', 'Have the oldest person tell the old crossing', 'Before the first bridge there was a rope, a goat and a great-uncle who could not swim. It takes until dusk.'),
        c('lamps', 'Hang lamps on the posts for the night', 'From the far bank the town looks, for once, as though it meant to be there.') ] },
    { openings: {
        teach: 'Your peg-setter has a hammer of his own now and two pupils, whom he speaks to very severely.',
        story: 'People have started bringing stools. The great-uncle has acquired a second goat since last year.',
        lamps: 'Someone from downriver saw the lamps and has come to look. She asks what is being celebrated, and nobody can say it briefly.' },
      choices: [
        c('welcome', 'Make room for strangers this year', 'Three come. One stays the winter and mends shoes.', 3),
        c('ours', 'Keep it small and our own', 'Nobody has to explain the goat. That is worth something.'),
        c('book', 'Get the day written into the town book', 'Hollis rules a line, writes it, blots it and looks pleased for most of a minute.') ] },
    { openings: {
        welcome: 'Bridge day has visitors now. There is a man selling ribbons who plainly has no idea what bridge it is.',
        ours: 'The same faces, a few more lines on them. Somebody has saved your place on the rail without being asked.',
        book: 'Hollis reads the entry aloud. It is one sentence, and she reads it as if it were a charter.' },
      choices: [
        c('boards', 'Look over the boards, as ever', 'Sound. You knock on each one regardless.'),
        c('supper', 'Sit down to the supper', 'You are given the end with the good cheese.'),
        c('children', 'Call the run', 'You say go. Some of the runners have runners of their own now.') ] },
  ] },
  { key: 'school', title: 'Reading day', lead: 'The year’s roll is being read by the orchard wall', mark: 'orchard_wall', season: 'spring', who: H, later: ['The roll is read indoors for rain, shoulder to shoulder, the windows running.', 'The teacher is new, and has mispronounced the second name. There is a long correction.', 'A grown woman reads this year who was once the smallest on a box.'], years: [
    { openings: {
        stand: 'Hazel reads the roll again. She glances once at the place where you stood, finds it, and goes on without stopping.',
        name: 'Hazel has put your name last again. People have begun waiting for it, which she knows, and she takes her time.',
        send: 'Hazel is home from the city school for the roll. She reads it beautifully and then complains about the food she has been missing.' },
      before: {
        stand: 'Hazel is reading the roll. She glances once at a spot by the wall where somebody before you used to stand, and goes on without stopping.',
        name: 'Hazel reads one name last, the name of the one who had your work before. People wait for it, and she takes her time.',
        send: 'Hazel is home from the city school for the roll. Someone before you paid toward that. She reads beautifully and then complains about the food.',
      },
      choices: [
        c('small', 'Ask a younger child to read one page', 'A boy called Pim reads six names and invents a seventh. It is entered and then struck out.'),
        c('gone', 'Ask that the dead be read too', 'It is longer and much quieter. Several people stay where they are afterwards.'),
        c('beasts', 'Have the new animals read as well', 'Forty-one hens and a goat named Reeve. Hollis bears it.') ] },
    { openings: {
        small: 'Pim has been practising since midwinter. So has a girl who thinks Pim cannot be trusted with numbers.',
        gone: 'This year people have brought the names they want remembered, on scraps, some of them misspelled with great care.',
        beasts: 'Word has spread. A woman has walked in from the next farm to have her ox entered.' },
      choices: [
        c('share', 'Split the roll between several voices', 'It sounds like a town talking to itself. Hazel conducts with a spoon.'),
        c('write', 'Help them copy it out fair first', 'Ink on everything. The book is the better for it and the table never recovers.'),
        c('sing', 'Suggest the names be half sung', 'Nobody knows a tune. One arrives anyway, somewhere around the Millers.') ] },
    { openings: {
        share: 'There are now more readers than pages, and a quarrel about who gets the page with the funny names.',
        write: 'Last year’s fair copy lies open on the wall. A child is tracing her own name in it with one finger, not quite touching.',
        sing: 'The tune has survived the winter, slightly altered, and is being defended by both versions.' },
      choices: [
        c('old', 'Ask Hollis to read this time', 'She protests, reads it dry as a bill, and has to stop once.', 3),
        c('newcomers', 'See that newcomers are read with the rest', 'A man who came in autumn hears his name among the others and studies the grass.', 3),
        c('quiet', 'Stand at the back and let it run itself', 'It does. That was the thing you wanted to find out.') ] },
    { openings: {
        old: 'Hollis has asked to do it again, while denying that she asked.',
        newcomers: 'The newcomers from last spring are showing this spring’s where to stand.',
        quiet: 'You are late, and it has started without you, exactly as it should.' },
      choices: [
        c('small', 'Find the youngest reader a box to stand on', 'From the box she can see everyone, and reads to the far end.'),
        c('gone', 'Add one name to those remembered', 'It is read in its turn. Someone touches your sleeve.'),
        c('beasts', 'Report a birth among the goats', 'Entered, with the time.') ] },
  ] },
  { key: 'ring', title: 'The longest night', lead: 'It is the season of the longest night at the ward ring', mark: 'marked_stone', season: 'winter', who: W, later: ['Cloud, no stars, and the lights seem closer for it.', 'A traveller has stopped to ask what you are all doing, and has stayed.', 'One of the old ones has not come. Somebody else has brought their loaf.'], years: [
    { openings: {
        bread: 'Frost on the stones, and three households have come with bread, each pretending to have been passing.',
        write: 'Wren has the town book open at page forty by lantern. The bread is there because it says there must be bread.',
        secret: 'Only Wren, with half a loaf under her shawl. “I was not sure you would remember,” she says, having waited an hour.' },
      before: {
        bread: 'Frost on the stones, and three households have come with bread. Somebody before you started it again, and Wren shows you where to set yours.',
        write: 'Wren has the town book open at page forty by lantern. The one before you had it written there, and the bread is there because the page says so.',
        secret: 'Only Wren, with half a loaf under her shawl. “There was one other who knew,” she says. “I have decided it may as well be you.”',
      },
      choices: [
        c('wait', 'Stay until the lights have gone round', 'Your feet stop belonging to you. The lights go round, slow, and one pauses where you are.'),
        c('milk', 'Bring warm milk as well', 'By morning the cup is upside down and perfectly dry.'),
        c('tell', 'Tell the children what the bread is for', '“A thank-you,” you say. “To the river.” One asks what the river did, and is up half the night being told.') ] },
    { openings: {
        wait: 'You are expected to sit it out again. Somebody has left a sack on your stone to keep the cold off.',
        milk: 'There are four cups this year. One is a very small one.',
        tell: 'The children have come to check your facts. They have brought their own bread and some objections.' },
      choices: [
        c('song', 'Ask Wren whether there were words', 'She hums four notes her grandmother used, and will not say she is certain of the fourth.'),
        c('dark', 'Have every lamp in the lane put out', 'You have not seen so many stars since you were short. The lights in the ring come up to meet them.'),
        c('each', 'Let each person say what they are thankful for', 'Mostly knees and dry hay. One answer that nobody will repeat.') ] },
    { openings: {
        song: 'Wren has remembered a fifth note in the night, and woke three people to hum it at them.',
        dark: 'The whole lane goes dark without being asked. Even the inn, which is losing money on it.',
        each: 'People have plainly been saving things up all year to say at the stone.' },
      choices: [
        c('far', 'Carry a heel of bread to the river itself', 'It goes under at once, though it should float.', 3),
        c('pass', 'Give someone younger the laying of the bread', 'She sets it down, adjusts it, and looks to you. You keep your hands in your pockets.', 3),
        c('wait', 'Sit it out in silence', 'Nothing happens, very completely. You go home warm and cannot account for it.') ] },
    { openings: {
        far: 'There is a path worn to the water now that was not there before.',
        pass: 'The girl who laid the bread has grown and is instructing her successor, strictly.',
        wait: 'Others have taken to sitting it out. The quiet is crowded.' },
      choices: [
        c('wait', 'Keep the watch', 'Round go the lights. You find you were counting with them.'),
        c('milk', 'Set down the milk', 'Cold by the time it touches the stone, and gone by morning.'),
        c('tell', 'Tell it again to whoever is new', 'It has grown a little in the telling. You let it.') ] },
  ] },
];

export const CUSTOMS: readonly Custom[] = [...FIRST, ...MORE];
