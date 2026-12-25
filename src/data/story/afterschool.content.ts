/**
 * S1 "After school" (opening-test lives only; docs/S1_SPEC.md). Two classmates, two activities each. Never drawn at random: the morning system picks the scene from saved state.
 * The `childActivity` effect is the only reward; everything else is plain `after:*` flags. No line assumes anything about anyone's awakening.
 */
import { content } from '../schemas';
import type { Cond, Effect } from '../schemas';

type C = { text: string; reply: string; effects?: Effect[]; show?: Cond };
const scene = (id: string, title: string, text: string, choices: C[]) => ({
  id, title, text, decks: ['opening:story'], kind: 'npc' as const,
  choices: choices.map(c => ({ text: c.text, ...(c.show ? { show: c.show } : {}), outcomes: [{ text: c.reply, effects: c.effects ?? [] }] })),
});
const set = (id: string, value: string): Effect => ({ op: 'flag', id, value });
const unset = (id: string): Effect => ({ op: 'unflag', id });
const then = (event: string): Effect => ({ op: 'startEvent', event });
const LEAVE: C = { text: 'I have to go', reply: '"All right. Another time."' };

/** The activity a classmate brings up again on a later day, and the person who then offers more. */
function ack(voice: 'curious' | 'cheery', activity: string, mem: string, text: string) {
  return scene(`as_ack_${activity}_${mem}`, 'About the other day', text, [
    { text: 'Go on', reply: '"Good. So."', effects: [unset(`after:tell:${activity}`), then(`as_offer_${voice}`)] },
    { text: 'See you', reply: '"See you."', effects: [unset(`after:tell:${activity}`)] },
  ]);
}

// ---------------------------------------------------------------- the curious classmate: the mill wheel
const GUESSES = [
  { id: 'water', say: 'More water', claim: 'more water turns it faster', seen: 'The sluice is half shut today. The wheel creeps round, and every paddle still dips as deep as before.' },
  { id: 'paddles', say: 'Longer paddles', claim: 'longer paddles would turn it faster', seen: 'One paddle has been mended with a longer board. It drags in the mud at the bottom, and the whole wheel stutters each time it comes round.' },
  { id: 'weight', say: 'A heavier wheel', claim: 'a heavier wheel would turn faster', seen: 'The wheel is black with water, heavy as it can be. It starts slowly after the sluice opens, and is just as slow to stop.' },
] as const;
const VERDICTS = [
  { id: 'kept', say: 'I still think so', reply: '"Then I will try to prove you wrong. That is how we find out."', later: 'you stuck to your answer' },
  { id: 'changed', say: 'I think something else now', reply: '"You changed it! Most people will not. Write that down." They write it down themselves.', later: 'you changed your mind out loud' },
  { id: 'unsure', say: 'I cannot tell yet', reply: '"Good. Not knowing yet is allowed. It goes on the list."', later: 'you said you could not tell' },
] as const;
const wheel = [
  scene('as_wheel_guess', 'The mill wheel', 'They sit you down where the whole wheel can be seen. "Before we look hard: what would make it go round faster? Guess first. It is no fun otherwise."', [
    ...GUESSES.map(g => ({ text: g.say, reply: '"All right. Now watch."', effects: [then(`as_wheel_look_${g.id}`)] })), LEAVE,
  ]),
  ...GUESSES.map(g => scene(`as_wheel_look_${g.id}`, 'Watching the wheel', `${g.seen} "Well?"`, [
    ...VERDICTS.map(v => ({ text: v.say, reply: v.reply, effects: [set('after:mem:wheel', `${g.id}_${v.id}`), { op: 'childActivity' as const, id: 'wheel', minutes: 120 }] })), LEAVE,
  ])),
  ...GUESSES.flatMap(g => VERDICTS.map(v => ack('curious', 'wheel', `${g.id}_${v.id}`, `"I keep thinking about the wheel. You guessed that ${g.claim}, and then ${v.later}. I have put both on the list."`))),
];

// ---------------------------------------------------------------- the curious classmate: the marked stone
const DID = [
  { id: 'traced', say: 'Trace the cut with a finger', reply: 'The groove is smooth at the top and rough lower down. It is three lines and a hook.', later: 'ran your finger along it' },
  { id: 'copied', say: 'Copy the shape in the dust, line by line', reply: 'You draw it twice to get the hook right: three lines and a hook.', later: 'copied it in the dust' },
  { id: 'left', say: 'Only look, and touch nothing', reply: 'You walk all round it. Three lines and a hook, facing the road.', later: 'looked without touching' },
] as const;
const TOLD = [
  { id: 'exact', say: 'Tell exactly what you saw', reply: '"Three lines and a hook. Only what was there. I can use that."', later: 'told me just what was there' },
  { id: 'idea', say: 'Tell it, and add your own idea of what it means', reply: '"A boundary mark? Maybe. I will write your idea next to it, not on top of it."', later: 'gave me your own idea as well' },
] as const;
const stone = [
  scene('as_stone_ask', 'The marked stone', '"There is a low stone south-west of town, past the mill pond, with something cut into it. I have only seen it from the path. Would you go and look at it properly, and tell me?"', [
    { text: 'I will go', reply: '"Come and find me afterwards. There is no hurry: it has been there a long time."', effects: [set('after:stone', 'asked')] },
    { text: 'Not today', reply: '"It is not going anywhere."' },
  ]),
  scene('as_stone_ask_again', 'The marked stone', '"The rain has been at that stone again. Would you go and look once more? Things show differently when it is washed."', [
    { text: 'I will go', reply: '"Good. Same stone, fresh eyes."', effects: [set('after:stone', 'asked')] },
    { text: 'Not today', reply: '"It is not going anywhere."' },
  ]),
  scene('as_look_stone', 'A low stone', 'A low grey stone, half in the grass. Something is cut into the face of it.', [
    ...DID.map(d => ({ text: d.say, reply: d.reply, effects: [set('after:stone', d.id)] })),
  ]),
  ...DID.map(d => scene(`as_stone_report_${d.id}`, 'What did you find?', '"You went! I can tell. What is on it?"', [
    ...TOLD.map(t => ({ text: t.say, reply: t.reply, effects: [set('after:mem:stone', `${d.id}_${t.id}`), unset('after:stone'), { op: 'childActivity' as const, id: 'stone', minutes: 60 }] })),
    { text: 'I will tell you later', reply: '"Do not forget any of it."', effects: [then('as_offer_curious')] },
  ])),
  ...DID.flatMap(d => TOLD.map(t => ack('curious', 'stone', `${d.id}_${t.id}`, `"The stone. You ${d.later}, and then you ${t.later}. I have been looking for another like it."`))),
];

// ---------------------------------------------------------------- the cheery classmate: a game on the green
const ROLES = [
  { id: 'chaser', say: 'I will chase', moment: 'You are gaining on the smallest of them when they trip and land on their knees.', picks: [
    { id: 'a', say: 'Stop and help them up', reply: 'They beam at you, then bolt before you remember you are it.', later: 'stopped to help the little one up' },
    { id: 'b', say: 'Tag them: that is the game', reply: 'They howl "not fair", laughing, and set off after you.', later: 'tagged without mercy' },
  ] },
  { id: 'runner', say: 'I will run', moment: 'The chaser is coming. Behind the woodpile is out of bounds, and nobody is looking that way.', picks: [
    { id: 'a', say: 'Stay in bounds', reply: 'You are caught by the fence, fair and square, and everyone cheers anyway.', later: 'got caught rather than cheat' },
    { id: 'b', say: 'Slip behind the woodpile', reply: 'You last to the very end. Your classmate saw, and taps their nose.', later: 'hid behind the woodpile' },
  ] },
  { id: 'caller', say: 'I will call who is safe', moment: 'Two of them shout that they touched the post first. Both look at you.', picks: [
    { id: 'a', say: 'Call it for the one you saw', reply: 'One grumbles, one crows. The game goes on.', later: 'called it the way you saw it' },
    { id: 'b', say: 'Call a draw and start again', reply: 'Groans, then everyone runs before the groaning is done.', later: 'called it a draw to keep the peace' },
  ] },
] as const;
const game = [
  scene('as_game_role', 'A game on the green', '"Post-and-run! We are short of one. What will you be?"', [
    ...ROLES.map(r => ({ text: r.say, reply: '"Ready? Go!"', effects: [then(`as_game_mid_${r.id}`)] })), LEAVE,
  ]),
  ...ROLES.map(r => scene(`as_game_mid_${r.id}`, 'In the middle of it', r.moment, [
    ...r.picks.map(p => ({ text: p.say, reply: p.reply, effects: [set('after:mem:game', `${r.id}_${p.id}`), { op: 'childActivity' as const, id: 'game', minutes: 120 }] })), LEAVE,
  ])),
  ...ROLES.flatMap(r => r.picks.map(p => ack('cheery', 'game', `${r.id}_${p.id}`, `"They are still talking about the game. You ${p.later}. I would have done something else, but I liked it."`))),
];

// ---------------------------------------------------------------- the cheery classmate: a tall tale
const HEROES = [
  { id: 'fox', say: 'A fox who wanted to be a baker', name: 'the fox who wanted to be a baker' },
  { id: 'mule', say: "A miller's mule who could count", name: "the miller's mule who could count" },
  { id: 'star', say: 'A star that fell in a duck pond', name: 'the star that fell in the duck pond' },
] as const;
const ENDS = [
  { id: 'home', say: 'And comes home again', name: 'came home again' },
  { id: 'onward', say: 'And goes further than anyone', name: 'went further than anyone' },
  { id: 'gone', say: 'And is never seen again', name: 'was never seen again' },
] as const;
const tale = [
  scene('as_tale_hero', 'A tall tale', '"Make one up with me. I will do the voices. Who is it about?"', [
    ...HEROES.map(h => ({ text: h.say, reply: '"Oh, I like them already."', effects: [then(`as_tale_end_${h.id}`)] })), LEAVE,
  ]),
  ...HEROES.map(h => scene(`as_tale_end_${h.id}`, 'How it ends', `They are on their feet, doing all the voices of ${h.name}. "And then? How does it end?"`, [
    ...ENDS.map(e => ({ text: e.say, reply: `"...and ${e.name}." They take a bow to nobody in particular.`, effects: [set('after:mem:tale', `${h.id}_${e.id}`), { op: 'childActivity' as const, id: 'tale', minutes: 120 }] })), LEAVE,
  ])),
  ...HEROES.flatMap(h => ENDS.map(e => ack('cheery', 'tale', `${h.id}_${e.id}`, `"I told our one at supper, about ${h.name}. When I got to where they ${e.name}, my little cousin would not go to bed."`))),
];

// ---------------------------------------------------------------- what each of them offers
type Ask = 'm_peer_ask' | 'm_peer_ask_told' | undefined;
/** `ask`: the question about the awakening this classmate still has open, so it can be answered in the afternoon too. */
function offer(voice: 'curious' | 'cheery', ask: Ask) {
  const id = `as_offer_${voice}${ask ? `_${ask}` : ''}`;
  const about: C[] = ask ? [{ text: 'About what you saw', reply: 'They drop their voice.', effects: [then(ask)] }] : [];
  return voice === 'curious'
    ? scene(id, 'After school', '"I have a few things I want to find out. Are you busy?"', [
      { text: 'The mill wheel', show: { childOpen: 'wheel' }, reply: '"This way."', effects: [then('as_wheel_guess')] },
      { text: 'The marked stone', show: { childOpen: 'stone', notFlag: 'after:stone' }, reply: '"Listen."', effects: [{ op: 'if', cond: { flag: 'after:mem:stone' }, then: [then('as_stone_ask_again')], else: [then('as_stone_ask')] }] },
      { text: 'Never mind the stone', show: { flag: 'after:stone' }, reply: '"Then I will go myself one day."', effects: [unset('after:stone')] },
      ...about,
      { text: 'Just talk', reply: '"Did you know the mill pond never freezes at one end? Nobody will say why."' },
      { text: 'Not today', reply: '"Another day, then."' },
    ])
    : scene(id, 'After school', '"There you are! Nobody should spend an afternoon alone. What shall we do?"', [
      { text: 'A game on the green', show: { childOpen: 'game' }, reply: '"Come on, then!"', effects: [then('as_game_role')] },
      { text: 'A tall tale', show: { childOpen: 'tale' }, reply: '"Sit. No, there. Better."', effects: [then('as_tale_hero')] },
      // S3: offered once a game has been played together
      { text: 'Sticks on the green', show: { all: [{ flag: 'after:mem:game' }, { childOpen: 'practice' }] }, reply: '"Yes!"', effects: [{ op: 'if', cond: { any: [{ knows: { key: 'sessions:martial', min: 5 } }, { flagIs: { id: 'practise:focus', value: 'martial' } }] }, then: [then('pr_martial_more')], else: [then('pr_martial')] }] },
      ...about,
      { text: 'Just talk', reply: 'You hear all about a goose that has taken against the baker.' },
      { text: 'Not today', reply: '"Tomorrow, maybe!"' },
    ]);
}
const offers = (['curious', 'cheery'] as const).flatMap(v => ([undefined, 'm_peer_ask', 'm_peer_ask_told'] as Ask[]).map(a => offer(v, a)));

export default content('event', [...offers, ...wheel, ...stone, ...game, ...tale]);
