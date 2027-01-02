/**
 * The weighty matters of a long life (systems/outings/late.ts): few, each once, each growing out of something the hero did or someone they raised.
 * `by` is who brings it. Names of townspeople change with the generations, so the words say "the Reeve", "the miller" and so on.
 */
export interface LateWay { id: string; say: string; reply: string; gold?: number; rel?: Record<string, number>; keepsake?: string }
export interface Late { id: string; by: 'odo' | 'hollis' | 'wren' | 'bramble'; title: string; text: string; ways: readonly [LateWay, LateWay] }
const O = 'hl_miller_odo', H = 'hl_reeve_hollis', W = 'hl_herbalist_wren', B = 'hl_tamer_bramble';

export const LATE: readonly Late[] = [
  { id: 'bridge', by: 'hollis', title: 'Your crossing is worn out', text: 'The crossing you saw built has had its years. “The young ones have drawings,” says the Reeve. “You will hate them. Same again, or theirs?”',
    ways: [{ id: 'same', say: 'Build it as it was', reply: 'Peg for peg. Somebody finds your mark on an old timber and copies it onto the new one.', rel: { [H]: 5 } },
      { id: 'theirs', say: 'Let them build theirs', reply: 'It is not what you would have done. It is wider, and carts love it, and in a year nobody remembers arguing.', rel: { [H]: 8, [O]: 3 } }] },
  { id: 'schoolname', by: 'hollis', title: 'A name over the door', text: '“The school wants a name over the door,” says the Reeve, looking anywhere but at you. “There has been a vote. It was not close.”',
    ways: [{ id: 'mine', say: 'Let it be yours', reply: 'The letters are cut a little crooked by the oldest pupil. You would not have them straightened for anything.', rel: { [H]: 4 } },
      { id: 'pupil', say: 'Name it for a child who learned there', reply: 'A carter’s daughter who went on to read law in the city. She comes to see it and cannot speak.', rel: { [H]: 7, [W]: 4 } }] },
  { id: 'toll', by: 'odo', title: 'The toll that outlived its reason', text: '“That toll you set,” says the miller. “It paid for the repairs long ago. It is now paying for a very nice chair at the toll house.”',
    ways: [{ id: 'end', say: 'End it', reply: 'The box is broken up for kindling. The man in the chair takes the chair.', rel: { [O]: 8 }, gold: 30 },
      { id: 'keep', say: 'Keep it for the next bridge', reply: 'Somebody will bless you in sixty years. Not the miller, today.', rel: { [H]: 6, [O]: -3 } }] },
  { id: 'leave', by: 'hollis', title: 'Your pupil wants their own door', text: 'The one you took on is not a child now, and says so badly, three times, before getting to it: a place of their own, with their own name over it.',
    ways: [{ id: 'own', say: 'Send them out with your blessing', reply: 'You give them your second-best tools. They pretend not to know which they are.', rel: { [H]: 3 } },
      { id: 'stay', say: 'Ask them to stay and run yours with you', reply: 'A long look. “Partners, then,” they say, and you find you have agreed to it.', gold: 20 }] },
  { id: 'return', by: 'hollis', title: 'They have brought someone', text: 'The one you sent out is back, grey at the temple, with a child half hidden behind them. “This one watches everything,” they say. “I cannot teach watching.”',
    ways: [{ id: 'teach', say: 'Take an afternoon with the child', reply: 'The child asks why forty times. On the forty-first you do not know, and that is the one they remember.', keepsake: 'keepsake_late_drawing' },
      { id: 'trust', say: 'Tell your old pupil they can', reply: 'They stand very still. Then they take the child’s hand and begin, right there, getting it nearly right.', rel: { [H]: 6 } }] },
  { id: 'firstone', by: 'wren', title: 'What were they really like?', text: 'The gardener’s question comes sideways, over the weeding. “You knew the first of us. The family says a saint. You were there.”',
    ways: [{ id: 'truth', say: 'Tell it as it was', reply: 'Temper, kindness, cheating at cards and all. They laugh until they have to sit on the path.', rel: { [W]: 10 } },
      { id: 'better', say: 'Tell the better version', reply: 'They nod, satisfied, and go on weeding a little straighter than before.', rel: { [W]: 4, [H]: 3 } }] },
  { id: 'ledger', by: 'hollis', title: 'The second ledger', text: 'The quiet ledger has been found at the back of a press. Every debt in it is older than the people who owe it. The Reeve puts it in front of you because your hand is in it.',
    ways: [{ id: 'burn', say: 'Burn it', reply: 'It goes up quickly. Nobody is told, which was rather the point of the book.', rel: { [H]: 4, [O]: 6 } },
      { id: 'read', say: 'Read each name to its family first', reply: 'It takes a month of doorsteps. Two families pay anyway, out of pride, and will not be refused.', rel: { [H]: 8 }, gold: 25 }] },
  { id: 'seed', by: 'wren', title: 'The last of the old bed', text: 'One plant is left from the bed behind the shed, and it has set seed for the first time in years. The gardener holds the paper twist out to you, not sure whose it is to give.',
    ways: [{ id: 'town', say: 'A pinch to every house', reply: 'By summer it is in window boxes that will forget to water it, and in three that will not.', rel: { [H]: 5, [W]: 5 } },
      { id: 'one', say: 'All of it to the gardener', reply: 'They fold the twist into their shirt and walk off without saying goodbye, which you understand.', rel: { [W]: 12 } }] },
  { id: 'memoir', by: 'hollis', title: 'For the town book', text: '“Before one of us dies,” says the Reeve, who is forty years your junior, “the book wants your account. One page is free. What goes at the top?”',
    ways: [{ id: 'town', say: 'What the town did', reply: 'A page of other people’s names. Yours is at the bottom, as the one who saw.', rel: { [H]: 8, [O]: 3, [W]: 3, [B]: 3 } },
      { id: 'self', say: 'What you did', reply: 'Plain and dated, without modesty. It is a very useful page, and people will argue with it for years.', gold: 40 }] },
  { id: 'reader', by: 'hollis', title: 'Somebody read your page', text: 'A young woman has walked from two valleys over with your page copied on the back of a bill. She has questions, numbered.',
    ways: [{ id: 'answer', say: 'Answer every one', reply: 'It takes three days. At number nineteen you change your mind about something you have believed for half a century.', keepsake: 'keepsake_late_page' },
      { id: 'walk', say: 'Walk her round the town instead', reply: '“That is not what I asked,” she says, and by the mill has stopped looking at her list.', rel: { [O]: 5, [W]: 5 } }] },
  { id: 'marker', by: 'bramble', title: 'A stone by the road', text: 'The goatherd has dragged a good flat stone to the roadside. “For you,” they say. “Not now. Well, now, while you can argue about the spelling.”',
    ways: [{ id: 'yes', say: 'Argue about the spelling', reply: 'It is cut with your name and one word you did not choose. The goats scratch themselves on it immediately.', rel: { [B]: 6 } },
      { id: 'millers', say: 'Ask for the old millers’ names instead', reply: 'Nobody has said them aloud in a lifetime. Now anyone passing can.', rel: { [B]: 4, [O]: 10 } }] },
  { id: 'round', by: 'odo', title: 'The long round', text: 'A sack for every door you ever carried to, and the miller wants to know if you will walk it once more, or send someone younger.',
    ways: [{ id: 'walk', say: 'Walk it yourself', reply: 'It takes until dark. At most doors the person is a stranger who has heard of you, and asks you in.', rel: { [O]: 8, [W]: 4, [B]: 4 } },
      { id: 'send', say: 'Send someone and wait at the mill', reply: 'They come back full of messages for you, and stay to deliver every one.', rel: { [O]: 10 } }] },
];
