/**
 * S3 "Your Interests" (opening-test lives only; docs/S3_SPEC.md): one practice scene and one further scene per interest, and what the person says at the third and tenth session.
 * Never drawn at random. `childPractice` is the only reward (through the S1 ledger). No scene grants a spell, recipe, item or profession, and nobody states a talent.
 */
import { content } from '../schemas';
import type { Cond, Effect } from '../schemas';

type C = { text: string; reply: string; effects?: Effect[]; show?: Cond };
const scene = (id: string, title: string, text: string, choices: C[]) => ({
  id, title, text, decks: ['opening:story'], kind: 'npc' as const,
  choices: choices.map(c => ({ text: c.text, ...(c.show ? { show: c.show } : {}), outcomes: [{ text: c.reply, effects: c.effects ?? [] }] })),
});
type Discipline = 'research' | 'magic' | 'alchemy' | 'bond' | 'smithing' | 'exploration' | 'faith' | 'martial';
type Way = [say: string, reply: string];
type Def = { d: Discipline; title: string; first: string; firstWays: Way[]; more: string; moreWays: Way[]; third: string; tenth: string };

const DEFS: Def[] = [
  { d: 'research', title: 'Study',
    first: '"Two travellers wrote about the same ford," the teacher says, and lays the pages side by side. "They do not agree. How will you begin?"',
    firstWays: [
      ['Mark where they differ', 'You find five differences. Two of them turn out to matter.'],
      ['Ask who each writer was', '"One sold boots and one walked in them. Does that help?" It does, a little.'],
      ['Draw the ford from each', 'Your two drawings will not sit on top of each other. You can see exactly where they part.'],
    ],
    more: '"Now write down something you believe," they say, "and then what would have to happen for you to stop believing it."',
    moreWays: [
      ['Something about the weather', 'You manage it on the third try. The second half is much harder than the first.'],
      ['Something about people', 'You choose "bakers are cheerful" and can already think of one who is not.'],
      ['Something about yourself', 'You write it, look at it for a long while, and keep it.'],
    ],
    third: '"Three times now you have stayed with a thing after it stopped being fun. That is most of study."',
    tenth: '"You ask what a page is for before you believe it. I did not teach you that half so much as you practised it."' },
  { d: 'magic', title: 'Quiet attention',
    first: '"No spells," says the teacher, and shuts the door. "Sit, and tell me how you will notice what is there when nothing is happening."',
    firstWays: [
      ['Close your eyes and wait', 'Mostly you notice your own knees. Once, briefly, there is something like warmth that is not from the stove.'],
      ['Watch a candle flame', 'The flame leans when nothing moves. It may be the draught. You are not certain.'],
      ['Count your breaths', 'You lose count at twenty-three, which is when you notice it: a stillness underneath.'],
    ],
    more: '"Again. This time, when you find it, let it go before it lets go of you."',
    moreWays: [
      ['Let go slowly', 'It thins like breath on a pane. You are tired, the pleasant kind.'],
      ['Let go all at once', 'You flinch and the chalk rolls off the slate. "Slower, next time," they say mildly.'],
      ['Hold it one breath longer, then let go', 'They watch you closely and then nod. "Just the one. Never two, alone."'],
    ],
    third: '"You come back to it without chasing it. Chasing is what hurts people."',
    tenth: '"You can sit with it and get up again when you choose. Many grown people cannot."' },
  { d: 'alchemy', title: 'Herbs',
    first: 'Wren hands you a basket. "Nothing gets brewed. First you learn not to spoil what you picked. Where do you start?"',
    firstWays: [
      ['Sort by kind before anything', '"Good. Mixed leaves are compost." You learn three by their stalks.'],
      ['Spread them out so none sweat', 'You cover two benches. "That is the whole secret, and people pay for it."'],
      ['Ask which spoils fastest', '"The soft ones. Do those while the dew is still a memory." You do those first.'],
    ],
    more: '"Today you weigh. Dried weight, fresh weight, and you write both."',
    moreWays: [
      ['Weigh each twice', 'One pair disagrees, and you find the wet leaf that caused it.'],
      ['Guess first, then weigh', 'Your guesses start badly and end nearly right.'],
      ['Ask why it matters', '"Because a spoonful of dry is a handful of fresh, and someone will take your word."'],
    ],
    third: '"You have stopped crushing the stalks. I was going to mention the stalks."',
    tenth: '"I would leave you with the drying racks for an afternoon. I have not said that to anyone who is not a bee."' },
  { d: 'bond', title: 'Animals',
    first: 'Bramble sets down a bucket of water. "You do not train a thing you cannot look after. What do you do first?"',
    firstWays: [
      ['Check the water and the shade', 'He grunts. From him this is a speech.'],
      ['Watch how each one stands', 'One favours a foot. You point. He finds the thorn.'],
      ['Sit near until they ignore you', 'It takes most of the hour. Then you can go anywhere among them.'],
    ],
    more: '"The old boar needs brushing. He decides whether it happens."',
    moreWays: [
      ['Let him smell the brush', 'He sniffs it, sighs hugely and turns his side to you.'],
      ['Start where he cannot see you flinch', '"Shoulder," says Bramble. "Clever." The boar closes his eyes.'],
      ['Wait for him to come', 'He makes you wait. Then he leans, and nearly knocks you over.'],
    ],
    third: '"They have stopped getting up when you arrive. That is the compliment."',
    tenth: '"You read them before you touch them. I cannot teach more of that than you have started."' },
  { d: 'smithing', title: 'Mill ironwork',
    first: 'Odo leads you under the wheel floor. "Pins, wedges, bands. Iron holds the whole mill up and nobody thanks it. Where do we look?"',
    firstWays: [
      ['Feel for anything loose', 'A wedge shifts under your thumb. Odo drives it home and looks pleased.'],
      ['Look for rust and cracks', 'You find rust like orange lace. "Grease," he says, and hands you the pot.'],
      ['Listen with the wheel turning', 'One knock comes a half beat late. It is the fourth pin.'],
    ],
    more: '"The millstone wants dressing. Little grooves, sharp edges. Slow work."',
    moreWays: [
      ['Follow the old lines exactly', 'Your grooves are shallow but true. "Shallow can be deepened."'],
      ['Ask what each groove is for', '"Flour has to get out, or it cooks." You cut with that in mind.'],
      ['Practise on the broken stone first', 'You ruin a corner of the old one and none of the good one.'],
    ],
    third: '"You put tools back where they were. I would marry that habit."',
    tenth: '"You found the fault before I did. I will deny it at the inn."' },
  { d: 'exploration', title: 'Walking the bounds',
    first: '"Once a year someone walks the parish stones and says whether they have moved," says Reeve Hollis. "They move when a neighbour wants more field. How will you check?"',
    firstWays: [
      ['Pace between them and count', 'Your paces are short, but they are always the same short.'],
      ['Draw what you see from each stone', 'By the third stone your drawing has a church, a split tree and a very large crow.'],
      ['Look for where the ground was dug', 'One stone sits in fresh earth. The reeve goes very quiet and writes something down.'],
    ],
    more: '"Today you lead. I follow, and I do not say a word until we are lost."',
    moreWays: [
      ['Steer by the mill wheel', 'You can hear it most of the way. When you cannot, you know which way you have gone.'],
      ['Steer by the old trees', 'One has lost a limb since last year, and you still know it.'],
      ['Stop often and look behind', '"Who taught you that?" You are not sure anyone did. The way home looks different from the way out.'],
    ],
    third: '"You look before you say where we are. Keep doing that."',
    tenth: '"I would take your word on a boundary. I would check it, but I would take it."' },
  { d: 'faith', title: 'The lamp observance',
    first: 'Your guardian trims the little lamp. "We do this the way my own people did. You may join in your own way. How?"',
    firstWays: [
      ['Say the words with them', 'You stumble on the long line, and they slow down without looking.'],
      ['Sit quietly beside them', 'The lamp ticks. Neither of you needs to say anything.'],
      ['Ask who it is for', 'They think a long time. "Those gone, those here. And so I stop rushing."'],
    ],
    more: '"Today you light it," they say, and put the taper in your hand.',
    moreWays: [
      ['Name someone to remember', 'They close their eyes at the name, and then add one of their own.'],
      ['Give thanks for something small', 'You choose the warm end of the loaf. They agree solemnly.'],
      ['Keep the silence yourself', 'You keep it longer than you thought you could.'],
    ],
    third: '"You came without being asked," they say. They do not make more of it than that.',
    tenth: '"When I am too tired to do it, I think you would," they say. "That is a comfort."' },
  { d: 'martial', title: 'Staff and footwork',
    first: '"Sticks!" Your classmate tosses you one. "No heads, no hands. First to lose their feet buys nothing, because we have nothing. What are you working on?"',
    firstWays: [
      ['Where your feet go', 'You trip twice and then not again. The second trip was theirs.'],
      ['Stopping theirs without flinching', 'The clack goes right up your arms. You keep your eyes open the third time.'],
      ['Waiting for them to swing first', 'They swing wildly out of sheer boredom, and you simply are not there.'],
    ],
    more: '"You have got annoying," says your classmate happily. "Again. Harder to guess this time."',
    moreWays: [
      ['Change your rhythm', 'Slow, slow, quick. They say that is cheating, which means it worked.'],
      ['Circle towards the sun', 'They squint and complain and lose a step.'],
      ['Call each move aloud to learn it', 'It sounds silly and you do not forget a single one.'],
    ],
    third: '"Three times and you still have all your fingers. You are getting good."',
    tenth: '"I cannot get round you any more," says your classmate. "Show me how."' },
];

/** the focus can be taken up again at any later session, so it stays changeable after the tenth */
const mine = (d: Discipline): C => ({ text: 'This is my thing now', show: { all: [{ knows: { key: `sessions:${d}`, min: 3 } }, { not: { flagIs: { id: 'practise:focus', value: d } } }] }, reply: '"Then we will go further with it."', effects: [{ op: 'flag', id: 'practise:focus', value: d }] });
/** The one rule for which scene opens: the further work after five sessions together, or at once for the child's own focus. */
export const openPractice = (d: string): Effect => ({ op: 'if', cond: { any: [{ knows: { key: `sessions:${d}`, min: 5 } }, { flagIs: { id: 'practise:focus', value: d } }] }, then: [{ op: 'startEvent', event: `pr_${d}_more` }], else: [{ op: 'startEvent', event: `pr_${d}` }] });
const practise = (d: Discipline): Effect => ({ op: 'childPractice', discipline: d, minutes: 120 });
const focusFlag = (d: Discipline) => ({ flagIs: { id: 'practise:focus', value: d } });
const NOT_NOW: C = { text: 'Not now', reply: '"Another day."' };
const scenes = DEFS.flatMap(x => [
  scene(`pr_${x.d}`, x.title, x.first, [...x.firstWays.map(([text, reply]) => ({ text, reply, effects: [practise(x.d)] })), mine(x.d), NOT_NOW]),
  scene(`pr_${x.d}_more`, x.title, x.more, [...x.moreWays.map(([text, reply]) => ({ text, reply, effects: [practise(x.d)] })), mine(x.d), NOT_NOW]),
  ...([[3, x.third], [10, x.tenth]] as const).map(([n, text]) => scene(`pr_rec_${x.d}_${n}`, `What they have seen: ${x.title.toLowerCase()}`, text, [
    { text: 'I want this to be my thing', show: { not: focusFlag(x.d) }, reply: '"Then we will go further with it."', effects: [{ op: 'flag', id: 'practise:focus', value: x.d }] },
    { text: 'I am still trying things', show: { not: focusFlag(x.d) }, reply: '"Try them all. It will keep."' },
    { text: 'Thank you', show: focusFlag(x.d), reply: '"You earned it."' },
  ])),
]);

export default content('event', scenes);
