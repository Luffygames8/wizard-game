/**
 * The first local operation of something larger (systems/outings/thread.ts): a courteous clerk who pays small debts in exchange for notes about children.
 * Only one gold thread on grey cloth is shown. No name, leader or creed for whatever lies behind it: that waits for creative review.
 * Nothing here is timed, nothing is forced, and no answer is marked right or wrong.
 */
export const CLUES = ['receipt', 'chalk', 'watch', 'slate', 'asked'] as const;
export type Clue = (typeof CLUES)[number];
export const LOOK_CLUE: Record<string, Clue> = { mile_three: 'receipt', stone_west: 'chalk', road_lookout: 'watch' };
export const ASK_CLUE: Record<string, { clue: Clue; label: string }> = {
  hl_miller_odo: { clue: 'slate', label: 'Ask about the slate by the scales' },
  hl_herbalist_wren: { clue: 'asked', label: 'Ask who has been calling round' },
};
export const WAYS = ['ask', 'read', 'offer', 'feel'] as const;
export type Way = (typeof WAYS)[number];
export const ENDINGS = ['exposed', 'asked', 'placed', 'turned', 'blind'] as const;
export type Ending = (typeof ENDINGS)[number];

export const CLUE_TEXT: Record<Clue, { title: string; text: string; take: [string, string] }> = {
  receipt: { title: 'A folded receipt', text: 'Wedged under the milestone, out of the rain: “Paid in full. Two children. The younger draws.” It is stitched shut with a single gold thread.',
    take: ['Keep it', 'It goes inside your shirt. Somebody paid a debt here, and wrote down something that was not money.'] },
  chalk: { title: 'Chalk at small heights', text: 'Low on the stone, lines of chalk at the heights of children, each with a small word beside it: “steady hands”, “sings true”, “looks before answering”.',
    take: ['Copy them down', 'You copy every line, heights and all. There are more of them than you expected.'] },
  watch: { title: 'Somebody sat here', text: 'Four small marks where a stool stood, and a scatter of pencil shavings. From here you can see every chimney in Millbrook.',
    take: ['Sit where they sat', 'From the stool’s place you could count who comes and goes. Somebody sat here for days.'] },
  slate: { title: 'The slate is clean', text: '“The mill’s slate,” says the miller, and shows it to you. There is nothing on it. “A very polite person paid every line in one morning. Asked after the families, too.”',
    take: ['Ask to hear it again', '“Polite,” the miller repeats. “Asked which ones had little ones. I answered. He was so nice about it.”'] },
  asked: { title: 'Somebody asked', text: '“Somebody was round,” says the gardener. “Very nice. Bought a tonic. Wanted to know which children here have the touch.”',
    take: ['Ask what was said', '“I said there was no such thing as a child without it. He wrote that down too.”'] },
};
export const CHILD_CHALK = 'Low on the stone, lines of chalk at the heights of children, each with a small word beside it. One, at exactly your height, says: “asks twice, then watches”.';

export const WAY_TEXT: Record<Way, { label: string; title: string; text: string; do: [string, string] }> = {
  ask: { label: 'Ask him why', title: 'A girl in the family', text: 'He considers the question for a long time. He has clearly been waiting for someone to ask it.',
    do: ['Wait for the answer', '“There was a girl in my family who could hear which ice would hold. Nobody wrote it down. She was hired out at nine for a debt of four silver and was dead at eleven. So now I write it down. I pay the debt first.”'] },
  read: { label: 'Read the book while he is at the ford', title: 'Line nineteen', text: 'He walks down to the ford to wash a pen. His book lies open on the folding table.',
    do: ['Read it', 'A page of towns, numbered. Millbrook is line nineteen. Beneath: “pages to the public letter-office, Aldermere, to be called for.” You close it before he turns.'] },
  offer: { label: 'Offer to help with the names', title: 'How it is done', text: '“Help?” He is delighted, and a little touched. “Nobody offers. Sit. I will show you how to write a child down kindly.”',
    do: ['Sit and learn', 'Pay first, then ask. Never write while they are looking. Never write “gifted”: write what they did. At the foot of each page, one stitch of gold.'] },
  feel: { label: 'Touch the gold thread', title: 'The thread is warm', text: 'One stitch of gold at his hem. You have the sense for such things, and it is not only thread.',
    do: ['Touch it', 'It is warm, and it tugs very faintly towards the capital, the way a dog looks at a door. He does not seem to feel it.'] },
};

export const ENDING_TEXT: Record<Ending, { say: string; reply: string; note: string }> = {
  exposed: { say: 'Have the book read aloud to the town', reply: 'The Reeve reads every line on the square. Some people are furious, and one woman asks for her page and keeps it. By evening the table is folded and he is on the east road.', note: 'The town knows what was being written.' },
  asked: { say: 'He may go on only if each child is asked first', reply: 'He thinks about it over a whole cup. “Asked. Out loud, by name, with the answer no allowed.” He crosses out the word “household” on the first page.', note: 'Nothing is written about a Millbrook child now without asking them.' },
  placed: { say: 'Help him place the Tarrow girl', reply: 'A family with more debts than beds, and a girl of twelve who says yes very fast. A cart comes. He pays, thanks you sincerely, and moves on down the road.', note: 'The Tarrow girl has gone to study somewhere far off.' },
  turned: { say: 'Persuade him to unpick the thread', reply: 'You do not argue. You ask what she would have said. In the end he cuts the stitch with his pen knife and burns the page, and asks whether anyone here needs letters written.', note: 'He stays, as a letter-writer.' },
  blind: { say: 'Quietly change Millbrook’s page', reply: 'While he sleeps through the heat you copy the page afresh: strong backs, fair singers, nothing of note. He reads it on waking, sighs, and folds his table for a better town.', note: 'Only you know what was left out.' },
};

export const LATER_TEXT: Record<Ending, { title: string; text: string; a: [string, string]; b: [string, string] }> = {
  exposed: { title: 'The family that wanted the letter', text: 'A year on. A mother finds you on the rise above the road. “My boy wanted that place. You read it out like it was a crime. What does he have now?”',
    a: ['Help them apply openly', 'It takes an evening, three drafts and the paper for them. You pay the carrier, and it goes under their own name.'], b: ['Let it rest', 'She nods slowly and goes down the hill. You are not sure you were asked to answer.'] },
  asked: { title: 'One no, one yes', text: 'A year on. Two children were asked. One said no and her father is still shouting about it. One said yes and leaves on Fourthday.',
    a: ['Back the one who said no', 'You sit at their table until the shouting is done. The word no stays said.'], b: ['See the other off', 'You carry her box to the cart. She does not look back until the last possible moment.'] },
  placed: { title: 'A letter from the girl', text: 'A year on. A letter, neat and happy. She is taught well, eats twice a day and may not say where she is.',
    a: ['Ask for her home at midsummer', 'A long wait, and then she comes, taller, and careful about what she says. She comes.'], b: ['Only write back', 'You send news of the mill and the goats. Her next letter asks for more of both.'] },
  turned: { title: 'Two courteous people', text: 'A year on. Two courteous people with grey cuffs are asking on the road after a clerk who used to keep a table here.',
    a: ['Say he moved on', 'They thank you, kindly, and write something down.'], b: ['Let him answer for himself', 'He comes up the hill, wipes his hands and tells them no. It is a short word and he needs two tries.'] },
  blind: { title: 'The one who wanted to be seen', text: 'A year on. A girl sits where the stool stood. “Nobody ever came for me,” she says. “I can do sums backwards. Nobody wrote it down.”',
    a: ['Find her an honest examination', 'It is a public one, two days off. You grumble about the cart and the decent coat. She sits it under her own name.'], b: ['Tell her why', 'She listens to all of it. “You should have asked me,” she says, and you find that you agree.'] },
};

/** when he is no longer about to answer for himself */
export const TURNED_GONE: { text: string; a: [string, string]; b: [string, string] } = {
  text: 'Some time on. Two courteous people with grey cuffs are asking on the road after a clerk who used to keep a table here. He is not here to answer.',
  a: ['Say he moved on', 'They thank you, kindly, and write something down.'], b: ['Say he wrote letters for people here', 'They look at each other for a long moment. Then they thank you, and do not write anything.'],
};
export const TALK_TEXT = {
  open: '“Lovely morning for it,” he says, and does not say for what. His pen has not stopped. One stitch of gold shows at his grey hem.',
  asked: '“I asked two this week,” he says. “One said no. I have written down nothing about her, not even that.” One stitch of gold shows at his grey hem.',
  turned: 'He is writing somebody’s letter to an aunt, and asking how many l’s are in it. The hem of his coat has a small, neat gap where something was cut away.',
};

export const BEFORE_TEXT: Record<Ending, string> = {
  exposed: '“Before your time,” they say on the road, “a book of our children was read out on the square. By the one before you. Some still argue about it.”',
  asked: '“Before your time,” they say, “the clerk was made to ask the children first. By the one before you. He still does.”',
  placed: '“Before your time the Tarrow girl went away to study,” they say. “The one before you helped. She writes.”',
  turned: '“The letter-writer? He was something else once,” they say. “The one before you talked him round.”',
  blind: '“Before your time a clerk sat up here a while and then gave up on us,” they say. “Said there was nothing of note. Funny thing to say.”',
};

export const FAR_TEXT = 'A wall of pigeonholes, and in one a stack of grey packets, each tied with a single gold thread. One is labelled Millbrook. There are about forty other labels, for towns you have never seen.';
