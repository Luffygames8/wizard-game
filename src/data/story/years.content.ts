/**
 * S8 "The years between" (opening-test lives only; docs/S8_SPEC.md). Moments that open up as the child gets older, chosen by the morning system, never drawn from a pool.
 * A choice may be remembered by the person it was said to; a later moment with `_<value>` variants speaks from that memory. A warm choice brings that person closer; every choice also leans the child one way (temper.ts).
 */
import { content } from '../schemas';
import type { Cond, Effect } from '../schemas';
import { leanOf } from './temper';

const WARM: Effect = { op: 'routineRel', amount: 3 };
/** every choice leans one way (temper.ts); a warm one leaves one mark and brings them closer, any other leaves two */
const lean = (id: string, i: number, warm?: boolean): Effect[] => { const way = leanOf(id, i); return way ? [{ op: 'temper', way, step: warm ? 1 : 2 } as unknown as Effect] : []; };
/** say, reply, warm, value to remember */
type Way = [string, string, boolean?, string?];
type M = { id: string; title: string; text: string; ways: Way[]; key?: string };
const scene = (m: M) => ({
  id: m.id, title: m.title, text: m.text, decks: ['opening:story'], kind: 'npc' as const,
  choices: m.ways.map(([say, reply, warm, value], i) => ({ text: say, outcomes: [{ text: reply, effects: [...(warm ? [WARM] : []), ...lean(m.id, i, warm), ...(value && m.key ? [{ op: 'remember', key: m.key, value } as Effect] : [])] }] })),
});
/** one scene per remembered value, and one (`_none`) for when nothing was kept */
const recall = (id: string, title: string, ways: Way[], texts: Record<string, string>) => Object.entries(texts).map(([v, text]) => scene({ id: `${id}_${v}`, title, text, ways }));

const PLAIN: M[] = [
  // ---------------------------------------------------------------- ten and up
  { id: 'yr_wall', title: 'The garden wall', key: 'wall', text: 'A stretch of the garden wall has come down. Your guardian hands you a stone and waits to see where you put it.', ways: [
    ['Biggest at the bottom', '"Who taught you that?" It was them.', true, 'careful'], ['Make it pretty', 'You set the white ones along the top. It holds, mostly.', true, 'pretty'], ['Ask why it fell', '"Frost, and a fool who built it." They built it.', false, 'asking']] },
  { id: 'yr_den', title: 'A place nobody knows', key: 'den', text: 'Your classmate shows you a gap behind the hay in the old loft and makes you swear.', ways: [
    ['Swear, and mean it', 'You shake on it with great solemnity and muddy hands.', true, 'sworn'], ['Ask who else knows', '"Nobody. A frog." The frog is let off.', true, 'sworn'], ['Say you cannot promise', 'They think about it. "That is better than a bad swear," they decide.', false, 'honest']] },
  { id: 'yr_river', title: 'The river in flood', key: 'river', text: 'The river is up and brown. Odo is counting what it carries past the mill.', ways: [
    ['Count with him', 'Three hurdles, one door. "Someone upstream is cold tonight."', true, 'count'], ['Ask where it all goes', 'He tells you about the weirs, one by one, for longer than you meant.', true, 'where'], ['Stand well back', '"Good," he says, without looking round.']] },
  // ---------------------------------------------------------------- eleven
  { id: 'yr_bread', title: 'First loaf', text: 'Your guardian says it is time you made the bread, and then sits down where they can watch.', ways: [
    ['Follow what you have seen them do', 'It is flat and it is yours. They eat two pieces without being asked.', true], ['Ask for each step', 'They enjoy this far more than they let on.', true], ['Improve on it', 'Nobody has put that much salt in anything before.']] },
  { id: 'yr_race', title: 'To the far stone', text: 'Your classmate has decided, on no evidence, that they are now faster than you.', ways: [
    ['Run it properly', 'It is close. You will both be disputing the finish for years.', true], ['Let them win', 'They know. "Do it right," they say, and you run it again.', true], ['Propose a different contest', 'Stone skimming is agreed. The argument continues in a new form.', true]] },
  { id: 'yr_letter', title: 'A letter to read', text: 'A letter has come and your guardian holds it a long way from their eyes, then holds it out to you.', ways: [
    ['Read it just as it is', 'It is from someone they have not spoken of. They have you read one line twice.', true], ['Skip the sad part', '"You have skipped something," they say. You go back.', true], ['Ask who it is from', '"Somebody who was here before you," they say, and then, later, more.', true]] },
  // ---------------------------------------------------------------- twelve
  { id: 'yr_slip', title: 'A cutting', key: 'slip', text: 'Wren gives you a rooted cutting in a cracked cup. "It is yours to lose."', ways: [
    ['Set it in the window', 'You turn it each morning so it does not lean.', true, 'window'], ['Plant it by the door', '"Brave," says Wren. "Or lazy. We will see which."', true, 'door'], ['Give it to your guardian', 'They pretend they have no use for it, and move it out of the draught twice that evening.', true, 'gave']] },
  { id: 'yr_question', title: 'One question', key: 'question', text: '"You may ask me one thing that is not in any lesson," says the teacher, "and I will answer it honestly."', ways: [
    ['Why did you come here?', '"I was sent for a year. That was some years ago."', true, 'here'], ['Were you ever bad at something?', '"Ropes," they say at once. "Every knot."', true, 'bad'], ['What comes after all this?', '"For you? More than one thing. Do not let anyone tell you one."', true, 'after']] },
  { id: 'yr_accounts', title: 'The household count', text: 'Your guardian lays the season\'s tallies on the table and asks you to add them, and not to be kind about it.', ways: [
    ['Add them twice', 'The second sum is the right one. They nod and say nothing for a while.', true], ['Say where it is short', '"I know," they say. "I wanted to see whether you would."'], ['Ask what you can go without', '"Nothing yet. Ask me again in a hard winter."', true]] },
  { id: 'yr_dare', title: 'The dare', text: 'The others want your classmate to walk the mill rail. Your classmate is looking at you.', ways: [
    ['Say it is a stupid dare', 'There is some jeering, and then a much better game.', true], ['Walk it with them on the low side', 'You both get across. Neither of you mentions your knees.', true], ['Go and fetch Odo', 'Nobody walks anything. You are not popular until supper.']] },
  // ---------------------------------------------------------------- thirteen
  { id: 'yr_gone', title: 'One fewer', text: 'Your classmate says an uncle wants them in another town, maybe next year, maybe not.', ways: [
    ['Say you would miss them', 'They look anywhere but at you. "Well. Obviously."', true], ['Ask if they want to go', '"Some days." It is the first time they have said so.', true], ['Talk about something else', 'They let you. It sits between you all afternoon.']] },
  { id: 'yr_small_one', title: 'Somebody smaller', text: 'A much younger child is crying by the well over a split toy boat. There is nobody else about.', ways: [
    ['Mend it', 'Pitch and a splinter. It lists to one side and is instantly the best boat.', true], ['Show them how to mend it', 'It takes three times as long. They do most of it.', true], ['Find their mother', 'You hand the matter over with relief on both sides.']] },
  { id: 'yr_boundary', title: 'The boundary walk', text: 'Reeve Hollis is walking the parish bounds and says you have the legs for it now.', ways: [
    ['Carry the marking staff', 'At each stone you strike once and say its name after her.', true], ['Ask what happens if a stone moves', '"Then somebody moved it," she says, and checks the next one harder.', true], ['Lag behind to look at things', 'She waits at the stile, and does not mind as much as she says.']] },
  { id: 'yr_night', title: 'Sitting up', text: 'Your guardian has a fever and says it is nothing, twice, in the wrong order.', ways: [
    ['Sit up with them', 'You change the cloth until the window greys. They remember it, though they will not say.', true], ['Fetch Wren', 'Wren comes grumbling with bark for tea. It breaks by morning.', true], ['Make the supper', 'It is porridge. It is eaten.']] },
  // ---------------------------------------------------------------- fourteen
  { id: 'yr_quarrel', title: 'Words', text: 'You and your guardian have had words about how late you came in. The morning is very quiet.', ways: [
    ['Say you are sorry', '"I was not angry. I was at the door for an hour." That is worse, and better.', true], ['Say why you were late', 'They hear it through. "Tell me that first next time."', true], ['Wait them out', 'They break first, about something to do with onions.']] },
  { id: 'yr_apprentice', title: 'Their new apron', text: 'Your classmate has begun helping at a trade and is wearing the apron as if it were armour.', ways: [
    ['Ask them to show you', 'They show you badly and proudly, and get one part very right.', true], ['Admire the apron', '"It is only an apron." They wear it for the rest of the month.', true], ['Tease them a little', 'They tease back, expertly. Some things hold.']] },
  { id: 'yr_lamed', title: 'The old boar', text: 'The old boar will not get up. Bramble has sat down in the straw beside him.', ways: [
    ['Sit down too', 'Nobody speaks for an hour. In the end he heaves up, offended, and eats.', true], ['Ask if it hurts him', '"Less than it did. More than he lets on." He shows you how to tell.', true], ['Bring water and go', 'Bramble raises two fingers from the straw.']] },
  // ---------------------------------------------------------------- fifteen
  { id: 'yr_advice', title: 'What would you do', text: 'Your guardian is weighing whether to take on a second field or a second worry. They ask what you would do.', ways: [
    ['Say take it, you will help', 'They look at you for a long moment, counting the years you have left under this roof.', true], ['Say leave it', '"Hm. You may be the sensible one."', true], ['Ask what they want', 'It takes them a while to find an answer. Nobody has asked lately.', true]] },
  { id: 'yr_last', title: 'The goose again', text: 'The goose, ancient now, has cornered somebody very small against the baker\'s wall. Your classmate looks at you.', ways: [
    ['Advance together', 'The goose measures the pair of you, recalls an engagement elsewhere, and goes.', true], ['Teach the small one to flap a coat', 'They do it wonderfully. The office has passed on.', true], ['Let them have their own goose', '"Cruel," says your classmate, admiring, and you both watch to be sure.']] },
  { id: 'yr_teach_me', title: 'Taking the lesson', text: 'The teacher has lost their voice and holds out the chalk to you.', ways: [
    ['Take it', 'You explain one thing three ways. The third lands, and you feel it land.', true], ['Ask them to write what to say', 'You read it out in your own order. They let the order stand.', true], ['Shake your head', 'They shrug and set slates. Another year, perhaps.']] },
];

const LATER = [
  // thirteen
  ...recall('yr_river_back', 'The weir', [['Help him set the new boards', 'They go in crooked, then true. The water obeys.', true], ['Hold the lamp', 'You hold it very still for a very long time.', true], ['Watch from the bank', 'He waves once, which is for you.']], {
    count: '"You counted the doors with me," says Odo. "Come and see what I have done about the weir."',
    where: '"You asked where it all goes," says Odo. "I have altered where. Come and look."',
    none: 'Odo is rebuilding the weir boards and could use somebody with two dry hands.' }),
  // fourteen
  ...recall('yr_wall_back', 'The wall again', [['Mend it together', 'You work without talking, each knowing which stone the other wants.', true], ['Let them sit and watch', 'They direct from an upturned bucket, enjoying it enormously.', true], ['Say it can wait', '"So it can," they say, and it does, until you both give in.']], {
    careful: 'The wall has stood three winters except one corner. "Your end held," your guardian says. "Mine did not."',
    pretty: 'The white stones along your end of the wall have gone green. "I look at them," your guardian admits, "from the window."',
    asking: '"You asked why it fell," says your guardian, looking at a new gap. "Frost again. And the same fool."',
    none: 'The frost has had the garden wall again, and your guardian is looking from the stones to you.' }),
  // fifteen
  ...recall('yr_den_back', 'Up in the loft', [['Sit there a while', 'You both fit less well than you did. You stay until your legs sleep.', true], ['Ask what they think comes next', 'They talk until the light goes. So do you.', true], ['Say it is a bit small now', '"Speak for yourself," they say, wedged.']], {
    sworn: '"You never told," says your classmate, up in the loft. "I would have known. Come on, before we are too big for it."',
    honest: '"You would not swear," says your classmate, up in the loft, "and then you never told anyone anyway."',
    none: 'Your classmate takes you to a gap behind the hay that they have kept for years.' }),
  ...recall('yr_slip_back', 'The cutting, grown', [['Take a cutting from it', 'Wren watches you choose the place, and does not correct you.', true], ['Tell her how it nearly died', 'She has nearly killed better. She lists them.', true], ['Say it mostly looked after itself', '"The good ones do. You still had to not kill it."']], {
    window: 'The plant in the window has outgrown its third cup. Wren has come to look. "You turned it," she says. "You can see."',
    door: 'What you planted by the door now has to be ducked under. "Brave after all," says Wren.',
    gave: 'Wren finds your cutting thriving on your guardian\'s sill, fussed over daily. "Well given," she says.',
    none: 'Wren pauses by your door, where something has seeded itself and done rather well.' }),
  ...recall('yr_question_back', 'Another question', [['Answer it honestly', 'The teacher writes nothing down, and listens as if they will remember it.', true], ['Say you do not know yet', '"At fifteen that is the correct answer. Keep it honest."', true], ['Turn it back on them', 'They laugh. "Cheek. Fair cheek."', true]], {
    here: '"You once asked why I came," says the teacher. "Now I ask you: would you stay?"',
    bad: '"You once asked what I was bad at," says the teacher. "Tell me what you are bad at that you still do."',
    after: '"You once asked what comes after," says the teacher. "You are nearly at it. What do you think now?"',
    none: '"Three years I have watched you," says the teacher. "What do you want that nobody has offered?"' }),
];

/**
 * S9: problems anyone can meet in an ordinary way; a child who has made one interest their own, and kept at it, sees one more way. The extra way pays exactly
 * what the others do: it changes what happens, not what is gained.
 */
type P = { id: string; title: string; text: string; ways: Way[]; skilled: [string, string, string][] };
const PROBLEMS: P[] = [
  { id: 'yr_p_well', title: 'The bucket in the well', text: 'The well rope has parted and the bucket is at the bottom. Your guardian is looking into the dark.', ways: [
    ['Fish for it with a hook', 'It takes most of the morning and all of your patience. Up it comes.', true], ['Borrow a bucket', 'The neighbour lends one and tells you about their knees.', true]],
    skilled: [['smithing', 'Forge a grapnel from the old hasps', 'Three bent tines and a ring. It bites at the second cast. "Keep that," says your guardian.'], ['research', 'Work out where it must have swung', 'You drop a pebble, listen, and put the hook down once, in the right place.']] },
  { id: 'yr_p_sick', title: 'The goat that will not eat', text: 'A neighbour\'s goat stands with her head low and will not touch her feed.', ways: [
    ['Walk her about', 'She objects, then belches enormously, and feels much better.', true], ['Run for someone who knows', 'You bring help at a trot. It was the right thing and it was quick.', true]],
    skilled: [['bond', 'Read how she is standing', 'Weight off the left, ears slack: a stone in the foot, not the gut. You have it out in a moment.'], ['alchemy', 'Look at what she has been eating', 'Ragwort in the hay. You pull it all out before she, or anything else, has more.']] },
  { id: 'yr_p_lost', title: 'Not home by dark', text: 'A small child has not come home. Lamps are being lit along the street.', ways: [
    ['Call along the lanes', 'Somebody else finds them asleep in a cart, but you covered three lanes.', true], ['Stay with the mother', 'You keep the fire and say nothing foolish. That is harder than it looks.', true]],
    skilled: [['exploration', 'Go by the ways a small person would take', 'Under the fence, not round it. You find them by the culvert, cross and unhurt.'], ['magic', 'Be very still and listen', 'Under all the calling there is one thin, cross voice, from the loft over the stable.']] },
  { id: 'yr_p_fight', title: 'Blows at the pump', text: 'Two bigger children are about to hit each other over a turn at the pump.', ways: [
    ['Shout for a grown-up', 'You have a remarkable voice. Doors open. It is over.', true], ['Offer to pump for both', 'Nobody can be that angry with someone doing their work for them.', true]],
    skilled: [['martial', 'Step in where neither can swing', 'You stand just so, between, and neither has room to begin. They look surprised to be finished.'], ['faith', 'Speak as at the lamp, low and even', 'They drop their voices to hear you, and cannot get them up again.']] },
];
const PRACTISED_MIN = 10;
const problems = PROBLEMS.map(p => {
  const base = scene({ id: p.id, title: p.title, text: p.text, ways: p.ways });
  return { ...base, choices: [...base.choices, ...p.skilled.map(([d, say, reply]) => ({ text: say, show: { practised: { discipline: d, min: PRACTISED_MIN } } as Cond, outcomes: [{ text: reply, effects: [WARM, ...lean(p.id, 0, true)] }] }))] };
});

export default content('event', [...PLAIN.map(scene), ...LATER, ...problems]);
