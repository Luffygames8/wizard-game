/**
 * Matters for later life (joined to sit.table.ts). Each opens only because of something settled years before: a person who stayed, a custom handed on, an
 * apprentice taken. They wait for the hero's late thirties and after, with years between their parts. A teller `folk:<key>` is that settled person; `town` needs no one in particular.
 */
import type { Gate, SitChoice, Thread } from './sit.table';

const H = 'hl_reeve_hollis', O = 'hl_miller_odo', W = 'hl_herbalist_wren';
type Extra = Omit<SitChoice, 'id' | 'say' | 'reply'>;
const c = (id: string, say: string, reply: string, extra: Extra = {}): SitChoice => ({ id, say, reply, ...extra });
const end = (id: string, say: string, reply: string, trace: string, before: string, extra: Extra = {}): SitChoice => c(id, say, reply, { ...extra, trace, before });
const G: Gate = { grown: true };

export const LATER: readonly Thread[] = [
  { key: 'colour', gap: 10, teller: 'folk:nan', beats: [
    { id: 'colour1', title: 'The pupil’s colour', lead: 'Something is wrong at Nan’s dye works', mark: 'willow_bank', when: { grown: true, age: 36, settled: ['nan', 24] },
      text: 'Nan’s pupil, grown now and very good, has made a red that Nan cannot. Nan has looked at it for three days. “I taught that girl to stir,” she says. “What did I do after that?”',
      alt: [[{ lesson: ['nan', 'colour'] }, 'Nan’s pupil has made a red neither of you can. Nan holds it next to the scrap you once threw together. “You two,” she says. “Doing things by feel. I cannot bear it.”']],
      choices: [
        c('praise', 'Tell Nan to say it is good, out loud', 'It takes her until evening. The pupil drops the spoon.', { rel: { 'folk:nan': 4 } }),
        c('learn', 'Tell Nan to ask to be taught it', '“Me. Ask her.” A long silence. “Which days?”', { rel: { 'folk:nan': 3, [W]: 3 } }),
        c('race', 'Set them both to make it, side by side', 'A week of vats. Neither wins and the whole bank goes pink.', { rel: { [O]: 3 } }),
      ] },
    { id: 'colour2', title: 'A buyer for the red', lead: 'A man from the city wants Nan’s red, and all of it', mark: 'willow_bank', when: G,
      text: 'He will buy every bolt, for years, on one condition: nobody else gets the red, and nobody else gets taught. The purse on the drying frame is larger than the frame.',
      alt: [[{ did: { colour1: ['learn'] } }, 'Nan and her pupil make the red together now. A city buyer wants all of it, for years, if neither ever teaches another soul. They have both turned to look at you.']],
      choices: [
        c('no', 'Say a thing nobody may learn will die', 'Nan sends him off. She counts what she has turned down, then counts it again.', { rel: { 'folk:nan': 4, [H]: 3 } }),
        c('part', 'Sell him the bolts, not the silence', 'He haggles a day and takes it. The frame gets a new roof.', { rel: { 'folk:nan': 3 } }),
        c('yes', 'Say it is her living and she may take it', 'She takes it. The vats by the red one are screened off with sacking, and stay so.', { rel: { 'folk:nan': 2, [H]: -3 } }),
      ] },
    { id: 'colour3', title: 'Who gets the recipe', lead: 'Nan wants to settle what happens to the red', mark: 'willow_bank', when: G,
      text: 'Nan has grey in her hair and a page with more crossings-out than words. “It is written, as near as a red can be. Where does it live after me?”',
      alt: [[{ did: { colour2: ['yes'] } }, '“I said nobody,” says Nan, over a page in her lap. “I meant while he paid. He has stopped paying. Where does it live now?”']],
      choices: [
        end('book', 'In the town book, for anyone', 'Hollis finds it a page between drainage and dogs.', '“My red is on a public page,” says Nan. “Two villages have tried it. One got brown. I have never been happier.”', '“The red is in the town book,” says Nan. “It was settled so before your time. Go and look. Try not to get brown.”', { rel: { [H]: 5 } }),
        end('pupil', 'With the pupil, and hers to pass on', 'The pupil reads the page twice and puts it inside her shirt.', '“She has it. She changed a thing in it the first week. I am not allowed to know what.”', '“My pupil holds the red,” says Nan. “Someone before you said it should be hers. She is insufferable about it.”', { rel: { 'folk:nan': 5 } }),
        end('banks', 'Taught each year to whoever turns up', 'It becomes a noisy day with too many children in it.', '“Red day,” says Nan, with loathing and stained arms. “Thirty people. Your idea. Hold this.”', '“Red day is coming round,” says Nan. “Thirty people on my bank, all because of someone before you.”', { rel: { 'folk:nan': 3, [W]: 3, [O]: 3 } }),
      ] },
  ] },
  { key: 'wheels', gap: 10, teller: 'folk:joss', beats: [
    { id: 'wheels1', title: 'A second wheel', lead: 'Someone means to build another mill downriver', mark: 'heron_reeds', when: { grown: true, age: 38, settled: ['joss', 24] },
      text: 'Stakes in the shallows, and a young woman with a plan drawn on a flour sack. Joss stands watching her. “She is good,” Joss says, miserably. “Look at that race. She is very good.”',
      alt: [[{ lesson: ['joss', 'wheel'] }, 'Stakes in the shallows and a plan on a sack. Joss hands it to you, as someone who has set a stone. “Tell me it will not work,” Joss says. It will work.']],
      choices: [
        c('help', 'Have Joss show her where the floods come', 'Joss walks her along the bank for an hour, pointing, hating every helpful word.', { rel: { 'folk:joss': 4, [H]: 3 } }),
        c('object', 'Take Joss’s objection to the Reeve', 'It is heard. Building stops until the town has made up its mind, which it is in no hurry to do.', { rel: { 'folk:joss': 3, [H]: -3 } }),
        c('wait', 'Tell Joss to leave her be and watch', 'Joss watches, daily, from behind a willow that does not hide a miller.', { rel: { 'folk:joss': 2 } }),
      ] },
    { id: 'wheels2', title: 'Two mills, one river', lead: 'It is a dry summer and two mills want the water', mark: 'heron_reeds', when: G,
      text: 'The river is low enough to walk. Both wheels are still. The two millers stand on either side of the race with their arms folded in exactly the same way.',
      alt: [[{ did: { wheels1: ['object'] } }, 'She built after all, further down, and said nothing to anyone. Now the river is a trickle, both wheels are still, and she and Joss have their arms folded in the same way.']],
      choices: [
        c('days', 'Share the water by days', 'A notched stick settles whose morning it is. It is quarrelled over and obeyed.', { rel: { [H]: 5 } }),
        c('one', 'Get them to grind together at whichever wheel turns', 'Her gearing, Joss’s stones. The flour is the best in a generation.', { rel: { 'folk:joss': 5 } }),
        c('need', 'Let whoever has the poorest waiting go first', 'They have to compare slates to do it, and come away quiet.', { rel: { [O]: 3, [W]: 3 } }),
      ] },
    { id: 'wheels3', title: 'What the mills are to each other', lead: 'The two millers want it settled for good', mark: 'heron_reeds', when: G,
      text: '“Write it down,” says Joss. “We will not be here for ever and the next two may be idiots.” She nods. It is the first thing they have agreed without argument.',
      choices: [
        end('join', 'One mill with two wheels', 'They argue about whose name goes first until the light fails.', '“One mill,” says Joss. “Two of everything and one slate. I have never slept so long.”', '“It is one mill with two wheels,” says Joss. “Settled before your time, and it still confuses carters.”', { rel: { 'folk:joss': 5 } }),
        end('charter', 'A water rule in the town book', 'Hollis writes three pages and everyone pretends to have read them.', '“We follow page forty-four,” says Joss. “Rigidly. She once made me measure it in the rain.”', '“There is a water rule,” says Joss. “Someone before you had it written. We obey it to spite each other.”', { rel: { [H]: 6 } }),
        end('rivals', 'Stay rivals, with a truce in dry years', 'They shake hands on it, each squeezing rather hard.', '“I cut my price Monday,” says Joss with relish. “She cut hers Tuesday. The town is thrilled.”', '“We are rivals,” says Joss cheerfully. “Except when it is dry. That was the bargain, from before you.”', { rel: { [O]: 4, 'folk:joss': 3 } }),
      ] },
  ] },
  { key: 'reeve', gap: 10, teller: 'folk:hazel', beats: [
    { id: 'reeve1', title: 'The Reeve’s chair', lead: 'The town is asking who should be the next Reeve', mark: 'orchard_wall', when: { grown: true, age: 42, settled: ['hazel', 28] },
      text: 'The question has come up at last, and half the people asking it are looking at Hazel. She is looking at the ground. “I keep the book,” she says. “Keeping it is not the same as being asked things at night.”',
      choices: [
        c('stand', 'Tell her she already does the work', '“I do,” she says slowly. “That is the worst argument I have heard, because it is true.”', { rel: { 'folk:hazel': 4 } }),
        c('vote', 'Have the town choose properly, with others standing', 'Three names by nightfall, one of them a joke that is doing alarmingly well.', { rel: { [H]: 3, [O]: 3 } }),
        c('free', 'Tell her she may say no', 'Her shoulders come down a long way. “May I,” she says. She has not decided.', { rel: { 'folk:hazel': 5 } }),
      ] },
    { id: 'reeve2', title: 'The first hard week', lead: 'Hazel is acting as Reeve and something has gone wrong', mark: 'stone_north', when: G,
      text: 'A boundary quarrel, a burnt rick and a man who says he was Reeve’s cousin and is owed. Hazel has the book open and is not reading it. “Which first?”',
      alt: [[{ did: { reeve1: ['vote'] } }, 'Hazel won it, by nine. The man who lost by nine has a boundary quarrel, a burnt rick to blame on someone and all week to do it in. “Which first?” says Hazel.']],
      choices: [
        c('rick', 'The rick: someone has lost a winter', 'She goes in her best shoes and comes back without the shoes and with a promise of straw from four farms.', { rel: { 'folk:hazel': 3, [W]: 3 } }),
        c('stone', 'The boundary, before it grows', 'Your old surveys and her patience. It is a hand’s width in the end.', { rel: { 'folk:hazel': 4 } }),
        c('cousin', 'The cousin: be seen not to be pushed', 'She reads him the entry. There is no cousin in it. He has an urgent engagement elsewhere.', { rel: { [H]: 5 } }),
      ] },
    { id: 'reeve3', title: 'How the town is run', lead: 'Hazel wants to change how the town decides things', mark: 'orchard_wall', when: G,
      text: 'A year in the chair. “Everything comes to one person,” says Hazel. “It nearly broke the last one and they liked it. I do not.”',
      choices: [
        end('council', 'Five sit with her, by turns', 'Meetings triple in length. Nobody can now say they were not told.', '“Five chairs,” says Hazel. “Someone always brings soup. I sleep through the night.”', '“Five sit with me,” says Hazel. “It was argued for before your time. Come and take a turn.”', { rel: { 'folk:hazel': 4, [O]: 3 } }),
        end('open', 'Hear anyone, once a month, by the wall', 'The first one lasts until dark and is mostly about geese.', '“Wall day,” says Hazel. “Geese again. I would not give it up.”', '“We meet at the wall monthly,” says Hazel. “Somebody before you started it. Bring a goose grievance.”', { rel: { 'folk:hazel': 3, [W]: 4 } }),
        end('keep', 'Keep one chair, and train the next early', 'She picks a child who asks too many questions.', '“My successor is nine and has found two errors. I am delighted and want to shake them.”', '“There is one chair and a child in training,” says Hazel. “That was the advice, before you.”', { rel: { [H]: 5 } }),
      ] },
  ] },
  { key: 'newcomer', gap: 10, teller: 'town', beats: [
    { id: 'newcomer1', title: 'Why do you all do that?', lead: 'A newcomer is asking about the town’s days', mark: 'bridge_shallows', when: { grown: true, age: 46, given: true },
      text: 'A woman with two children has taken the end cottage. She has watched a day you handed on, from the back. “Everyone seems to know what to do,” she says. “What is it for?”',
      choices: [
        c('tell', 'Tell her how it began', 'It takes longer than you expected, and halfway you notice you are not sure of the order.', { rel: { [H]: 3 } }),
        c('join', 'Give her a job at the next one', '“What job?” “Holding something.” It is how most people start.', { rel: { [O]: 4 } }),
        c('ask', 'Ask what they did where she came from', 'Boats with candles. Her children correct the details. Somebody should write that down too.', { rel: { [W]: 4 } }),
      ] },
    { id: 'newcomer2', title: 'A day of her own', lead: 'The newcomers would like a day in the town’s year', mark: 'willow_bank', when: G,
      text: 'Candles on little boats, on a night in autumn. An old man says the river has customs enough. Her eldest is holding a boat and waiting to hear.',
      alt: [[{ did: { newcomer1: ['join'] } }, 'She has held things at every day for a year. Now she asks, carefully, whether there might be one night for boats with candles. An old man says the river has customs enough.']],
      choices: [
        c('yes', 'Set the first boat down with them', 'The old man watches it all the way to the bend and says the wick was badly trimmed.', { rel: { [W]: 4, [H]: 3 } }),
        c('book', 'Have it put to the town properly', 'It passes, with an amendment about fire.', { rel: { [H]: 5 } }),
        c('small', 'Suggest they keep it quietly, on the willow bank', 'They do. By the second year there are more boats than they made.', { rel: { [O]: 3 } }),
      ] },
    { id: 'newcomer3', title: 'Words by the bridge', lead: 'The town wants a few words cut by the bridge', mark: 'bridge_shallows', when: G,
      text: 'A mason has one stone and room for one line. People who do not agree about anything have asked you, as someone who remembers when most of this was a quarrel.',
      choices: [
        end('names', 'The names of who mended what', 'It is a very long line in very small letters.', 'A child is reading the bridge stone with a finger, and has reached the middle of it.', 'A child is reading the names on the bridge stone. The stone was lettered before your time.', { rel: { [H]: 5 } }),
        end('welcome', 'Come and hold something', 'The mason asks whether you are sure. You are.', 'Travellers quote the bridge stone back at people, holding out their hands.', '“Come and hold something,” says the stone by the bridge. It was chosen before your time.', { rel: { [O]: 4, [W]: 3 } }),
        end('blank', 'Leave it blank', 'Everyone is briefly furious and then, one by one, relieved.', 'Someone has chalked a word on the blank stone. Rain takes it and someone writes another.', 'There is a blank stone by the bridge, left so on purpose before your time. Somebody has chalked on it.', { rel: { [W]: 5 } }),
      ] },
  ] },
  { key: 'pupil', gap: 10, teller: 'town', beats: [
    { id: 'pupil1', title: 'Your apprentice comes home', lead: 'One you taught is waiting to show you something', mark: 'marked_stone', when: { grown: true, age: 50, apprentice: true },
      text: 'Your apprentice is by the old stones, doing the thing you taught, in a way you did not. It is quicker. It is possibly better. They are trying hard not to look at your face.',
      choices: [
        c('ask', 'Ask to be shown again, slowly', 'They slow down. Their ears go red with the effort of not being pleased.'),
        c('test', 'Give them something it will not work on', 'It does not work. They think for a long time, and then it does.'),
        c('warn', 'Tell them what you would be careful of', 'They hear you out. One part they clearly already learned the hard way.'),
      ] },
    { id: 'pupil2', title: 'A pupil of their own', lead: 'Your apprentice has been asked to take a pupil', mark: 'marked_stone', when: G,
      text: 'A boy has followed them for a month. “You took me,” says your apprentice. “How did you know you were fit to?” There is an honest answer to this and you are considering it.',
      choices: [
        c('truth', 'Say you did not know', 'A long breath. “Oh,” they say. “Oh, good.”'),
        c('signs', 'Say what you saw in them that made you risk it', 'They have never heard it. They look at the stones for a while.'),
        c('own', 'Say it is theirs to judge now', '“That is a terrible answer,” they say, and go to speak to the boy.'),
      ] },
    { id: 'pupil3', title: 'Two ways of doing it', lead: 'Your apprentice wants to teach it differently from you', mark: 'marked_stone', when: G,
      text: 'They have it written out, and your way is on the first page with a line through the middle of it. “I wanted you to hear it from me,” they say.',
      choices: [
        end('bless', 'Tell them to teach what works', 'They had prepared a long defence. It has nowhere to go.', 'There are people learning by the stones in a way that is not yours. Some of the words are.', 'By the stones a teacher is explaining something, and credits one who came before you.'),
        end('both', 'Ask that both ways be taught', '“Both,” they agree. “Yours first, so they can see why.”', 'A pupil recites your way, then theirs, and asks which you prefer. You are busy.', 'Two methods are taught by the stones. The older one was held on to, before your time.'),
        end('argue', 'Argue it out until one of you yields', 'It takes until moonrise. The line on page one ends up shorter.', 'Page one now reads as neither of you would have written it. It is better.', 'A much-corrected page one is read aloud by the stones. Two stubborn people made it, before you.'),
      ] },
  ] },
];
