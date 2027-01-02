/** What a townsperson does with a history (systems/outings/trust.ts): something offered to one they trust, or a thing to be had out with one they do not. */
export interface Way { id: string; say: string; reply: string }
export interface Tie { key: 'odo' | 'wren' | 'hollis' | 'bramble'; npc: string;
  warm: { label: string; title: string; text: string; ways: readonly [Way, Way] };
  cool: { label: string; title: string; text: string; ways: readonly [Way, Way] } }
export const TIES: readonly Tie[] = [
  { key: 'odo', npc: 'hl_miller_odo',
    warm: { label: 'Ask why he keeps looking at you', title: 'The second key', text: 'Odo waits until the stones are stopped. He has two iron keys on the table and pushes one an inch your way. “My father cut two,” he says. “I have not found a use for the second in nineteen years.”',
      ways: [{ id: 'share', say: 'Take the key, and a miller’s share', reply: 'The first share is counted out on the sack scales. He rounds it your way and dares you to mention it.' }, { id: 'teach', say: '“Teach me the stones instead”', reply: 'A long night of dressing the millstone by feel. Your knuckles will remember it longer than you will.' }] },
    cool: { label: 'Have it out with him', title: 'Across the counter', text: 'Odo serves you last, and by the exact weight. “I will sell to anyone,” he says, not looking up. “It does not follow that I like it.”',
      ways: [{ id: 'amends', say: 'Work a day at the mill, unpaid, and say why', reply: 'He lets you get to the afternoon before he says anything, and what he says is where the kettle is.' }, { id: 'stand', say: '“I would do the same again”', reply: '“At least you say it to my face.” He does not forgive it. He does, after a while, nod.' }] } },
  { key: 'wren', npc: 'hl_herbalist_wren',
    warm: { label: 'Follow her round the back', title: 'The bed behind the shed', text: '“Not a word to anyone.” Behind the shed, under old windows propped on bricks, Wren grows the things people would trample. “I have not shown this. You may have one thing from it.”',
      ways: [{ id: 'cutting', say: 'Ask for a cutting', reply: 'Three leaves of silver, wrapped wet, with instructions that take longer than the cutting did.' }, { id: 'lore', say: 'Ask how she keeps it alive', reply: 'Frost, drainage, and talking to it, which she denies while doing it. You take notes on your arm.' }] },
    cool: { label: 'Ask what you have done', title: 'The shut gate', text: 'Wren’s gate, which has never had a latch, has a latch. “You know what you did,” she says over it. “I am waiting to hear whether you do.”',
      ways: [{ id: 'amends', say: 'Spend the afternoon putting the bank back', reply: 'Willow stakes, mud to the knee. She watches from the top and at dusk the latch is off.' }, { id: 'stand', say: '“It needed doing”', reply: '“Then we disagree.” The latch stays. She still sells you what you need, at the gate.' }] } },
  { key: 'hollis', npc: 'hl_reeve_hollis',
    warm: { label: 'See why she shut the door', title: 'The other ledger', text: 'Hollis shuts the door, which she does not do. The ledger she opens is not the town’s. “What people owe that I have not written down,” she says. “I cannot carry it all. Which half will you take?”',
      ways: [{ id: 'debts', say: 'Take the quiet debts', reply: 'Four doors, four awkward talks, and one family that cries. Your own purse is a little heavier: she insists.' }, { id: 'words', say: 'Take the letters nobody else can write', reply: 'A widow’s claim, a son’s apology, a complaint about a goose. You learn what a sentence can cost.' }] },
    cool: { label: 'Ask what is written against you', title: 'A line in the margin', text: 'Hollis turns the roll so you can see your name, with a small mark beside it. “It is not a fine,” she says. “It is a memory.”',
      ways: [{ id: 'amends', say: 'Ask how a mark comes off', reply: 'A morning of copying the flood records. At noon she strikes the mark through, once, neatly.' }, { id: 'stand', say: '“Leave it. It is accurate.”', reply: 'She looks at you for some time. “So it is,” she says, and closes the book.' }] } },
  { key: 'bramble', npc: 'hl_tamer_bramble',
    warm: { label: 'Sit up with him and the old nanny', title: 'The old nanny', text: 'The eldest goat will not stand. Bramble has been beside her since noon. “She knows you,” he says. “I need to sleep an hour, and I do not trust anyone with that hour.”',
      ways: [{ id: 'watch', say: 'Take the hour, and the rest of the night', reply: 'Near dawn she gets up, looks insulted and eats your bootlace. Bramble sleeps until the sun is on him.' }, { id: 'learn', say: '“Show me what you are watching for”', reply: 'Breath, ears, the set of the hip. He shows you on her and then, absently, on you.' }] },
    cool: { label: 'Ask why the goats shy', title: 'Downwind', text: 'Bramble moves the goats when you come. “They are not fond,” he says. He does not claim to disagree with them.',
      ways: [{ id: 'amends', say: 'Mend the fold and keep quiet while you do', reply: 'By the last hurdle one of them is chewing your sleeve. He says nothing about it, loudly.' }, { id: 'stand', say: '“They are goats”', reply: '“Yes,” says Bramble. “Good judges.” You leave it there.' }] } },
];
