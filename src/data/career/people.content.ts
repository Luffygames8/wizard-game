/**
 * S16 (docs/S16_SPEC.md): scenes with the people of a working life. Served by systems/career, at most one in seasons apart, never in one that brought work.
 * Every one can be walked past. `with` says who it is: a client served well, a connection, a rival.
 */
import { content } from '../schemas';
import type { Effect } from '../schemas';

type Choice = { text: string; cost?: Effect[]; check?: { dc: number; using: ({ attr: 'intellect' | 'charisma' | 'willpower' | 'agility' } | { smithing: true })[]; label: string }; outcomes: unknown };
const say = (text: string, said: string, effects: Effect[] = [], cost?: Effect[]): Choice => ({ text, ...(cost ? { cost } : {}), outcomes: [{ text: said, effects }] });
const try_ = (text: string, check: Choice['check'], won: [string, Effect[]], lost: [string, Effect[]]): Choice => ({ text, check, outcomes: { success: [{ text: won[0], effects: won[1] }], fail: [{ text: lost[0], effects: lost[1] }] } });
const scene = (id: string, title: string, text: string, choices: Choice[]) => ({ id, title, text, decks: ['career'], kind: 'npc' as const, choices: choices as never });

const gold = (amount: number): Effect => ({ op: 'gold', amount });
const rel = (amount: number): Effect => ({ op: 'rel', npc: '$npc', amount });
const rep = (amount: number): Effect => ({ op: 'meter', id: 'reputation', amount, key: '$region' });
const honor = (amount: number): Effect => ({ op: 'meter', id: 'honor', amount });
const iron = (id: string, qty: number): Effect => ({ op: 'material', id, qty });
const rival = (craft: 'smithing' | 'beasts' | 'research', act: 'compete' | 'together' | 'share' | 'walk' | 'concede' | 'insist'): Effect => ({ op: 'careerRival', craft, act });
const mark = (craft: 'smithing' | 'beasts' | 'research', kind: string, diff: number): Effect => ({ op: 'careerMark', craft, kind, diff });

const contest = (id: string, title: string, text: string, craft: 'smithing' | 'beasts' | 'research', yes: string, both: string) => scene(id, title, text, [
  say(yes, 'It is judged by people who know the work.', [rival(craft, 'compete')]),
  say(both, 'It goes better than either of you would admit.', [rival(craft, 'together')]),
  say('Show them how you go about it', 'They listen harder than you expected.', [rival(craft, 'share')]),
  say('Keep to your own affairs', 'They shrug, and that is the end of it.', [rival(craft, 'walk')]),
]);
const quarrel = (id: string, title: string, text: string, craft: 'smithing' | 'beasts' | 'research') => scene(id, title, text, [
  say('Grant them the point', 'It costs you something to say it. They notice.', [rival(craft, 'concede')]),
  say('Stand by what you did', 'Neither of you gives an inch.', [rival(craft, 'insist'), rep(1)]),
  say('Let it lie', 'It lies there.'),
]);

export default [
  content('event', [
    scene('cw_patron', 'An Offer of Support', 'Somebody you have served well more than once has been thinking. "A sum each season, and when I need something, you come to me first. No paper. Say so and it ends."', [
      say('Accept', 'You shake hands on it.', [{ op: 'careerPatron' }, rel(5)]),
      say('Stay your own master', '"I thought you might." They do not seem offended.', [rel(2)]),
    ]),
    // ------------------------------------------------------------ smiths
    contest('cw_p_show', 'Two Pieces on One Table', 'At the season’s market a smith whose name you keep hearing has laid work out beside yours. "Shall we let people say?"', 'smithing', 'Let them judge', 'Make something together instead'),
    quarrel('cw_p_temper', 'A Word About Your Temper Line', 'The other smith has been telling people you quench too hot. "I say it because it is so. Or show me."', 'smithing'),
    scene('cw_p_supplier', 'A Price on the Side', 'Someone who knows you has a cartload of good stock and a debt falling due. "Take it now and it is yours cheap."', [
      say('Buy the steel', 'It is as good as they said.', [iron('steel', 3), rel(4)], [gold(-45)]),
      say('Lend them something toward the debt instead', 'They do not forget who did not haggle.', [rel(12), honor(2)], [gold(-20)]),
      say('Not this time', 'They try the next door.'),
    ]),
    scene('cw_p_advice', 'What Would You Do', 'A client you have served brings a cracked heirloom blade. "Can it be saved? Tell me truly."', [
      say('Tell them it cannot, and why', 'They are sorry, and they believe you.', [rel(6), honor(3)]),
      try_('Try to save it', { dc: 16, using: [{ smithing: true }], label: 'forge' },
        ['It holds. They tell the story for years.', [gold(40), rel(10), rep(4), mark('smithing', 'repair', 3)]],
        ['It parts along the old flaw. They say they knew the risk.', [rel(-4)]]),
      say('Sell them a new one and keep the old for stock', 'They agree, a little slowly.', [gold(30), iron('iron', 2), rel(-6), honor(-2)]),
    ]),
    scene('cw_p_workshop', 'Use of My Fire', 'A friend in the trade is going away a while. "My shelves are full and my hands will be elsewhere."', [
      say('Finish their waiting orders', 'Honest work, paid as agreed.', [gold(55), rel(8), mark('smithing', 'joint', 2)]),
      say('Take a share of their stock for your own work', 'Iron is iron.', [iron('iron', 4), rel(2)]),
      say('Wish them a good road', 'They lock up and go.'),
    ]),
    // ------------------------------------------------------------ tamers
    contest('cw_p_beast', 'Whose Way With It', 'A creature nobody can manage, and another handler who says they can. The owner will watch you both.', 'beasts', 'Take your turn against theirs', 'Work it between you'),
    quarrel('cw_p_method', 'The Way You Hold a Lead', 'The other handler saw you at work and did not like it. "You will teach that animal to be afraid of kindness."', 'beasts'),
    scene('cw_p_breeder', 'A Litter Nobody Planned', 'A breeder you know has more young than hands. "Half of them will be spoiled by summer."', [
      say('Give the season to the difficult ones', 'Three of them go to homes that keep them.', [gold(35), rel(10), mark('beasts', 'rearing', 2)]),
      say('Tell them what you would feed and when', 'They write it on the wall.', [rel(4), rep(1)]),
      say('You have your own animals to think of', 'They understand.'),
    ]),
    scene('cw_p_referral', 'A Friend of an Owner', 'Somebody you helped has sent a neighbour, who is holding a bitten hand and trying not to cry about the dog.', [
      try_('Go and see the animal now', { dc: 14, using: [{ attr: 'charisma' }], label: 'handling' },
        ['It was pain, not temper. A thorn a finger long.', [gold(30), rel(6), rep(3), mark('beasts', 'referral', 2)]],
        ['You cannot find the reason, and say so.', [rel(2)]]),
      say('Explain what to watch for, and ask nothing', 'They go home steadier than they came.', [rel(8), honor(2)]),
      say('Send them elsewhere', 'You name somebody.'),
    ]),
    scene('cw_p_expedition', 'After the Grey Herd', 'The other handler has a map and only two hands. "I would not ask if I thought anyone else could."', [
      say('Go with them', 'Sixteen hard days, and you bring back what neither would have alone.', [gold(80), rival('beasts', 'together'), { op: 'res', id: 'stamina', amount: -20 }]),
      say('Lend them your notes', 'They copy every page.', [rival('beasts', 'share')]),
      say('Stay', 'They go anyway, and come back thinner.'),
    ]),
    // ------------------------------------------------------------ scholars
    contest('cw_p_finding', 'Your Finding, Disputed', 'Another scholar has read your answer and published a different one. The same few people will read both.', 'research', 'Defend it in front of them', 'Go back over the evidence together'),
    quarrel('cw_p_priority', 'Who Saw It First', '"I had that in my notes a year before you." They may even believe it.', 'research'),
    scene('cw_p_publish', 'Something Worth Printing', 'Someone who knows your work has a press and an empty quarter. "Have you anything that will bear reading?"', [
      try_('Publish under your own name', { dc: 16, using: [{ attr: 'intellect' }], label: 'inquiry' },
        ['It is read, argued over and cited.', [rep(5), rel(4), mark('research', 'publication', 4)]],
        ['It is read, and somebody finds the soft place in it.', [rep(-2)]]),
      say('Put both your names on it', 'Safer, and shared.', [rel(10), gold(20), mark('research', 'publication', 2)]),
      say('It is not ready', 'They fill the quarter with almanac tables.'),
    ]),
    scene('cw_p_archive', 'The Locked Cabinet', 'A keeper you know has the key to papers nobody has read in two generations, for one evening.', [
      say('Read all night', 'Your eyes ache for a week. It was worth it.', [mark('research', 'archive', 3), { op: 'res', id: 'sanity', amount: -10 }, rel(3)]),
      say('Copy the index for them as thanks', 'They have wanted that for years.', [rel(12), rep(2)]),
      say('Decline', 'The cabinet stays shut.'),
    ]),
    scene('cw_p_sponsor', 'A Question With a Purse', 'A client offers to pay for an inquiry. It becomes clear which answer they are paying for.', [
      say('Take it, and report whatever is there', 'They pay half in advance and do not like what follows.', [gold(35), rel(-3), honor(3), mark('research', 'sponsored', 3)]),
      say('Find what they want found', 'The purse is heavy. The paper is thin.', [gold(100), rel(8), honor(-6), rep(-3)]),
      say('Decline', 'They will find somebody.', [rel(-2)]),
    ]),
  ]),
  content('opportunity', [
    { id: 'p_show', event: 'cw_p_show', with: 'rival', craft: 'smithing', diff: 3, cooldown: 12, when: { careerRival: { craft: 'smithing', min: -1 } } },
    { id: 'p_temper', event: 'cw_p_temper', with: 'rival', craft: 'smithing', diff: 3, cooldown: 20, when: { careerRival: { craft: 'smithing', max: -1 } } },
    { id: 'p_supplier', event: 'cw_p_supplier', with: 'contact', craft: 'smithing', diff: 2, cooldown: 20, when: { renown: { craft: 'smithing', min: 1 } } },
    { id: 'p_advice', event: 'cw_p_advice', with: 'client', craft: 'smithing', diff: 3, cooldown: 24, when: { renown: { craft: 'smithing', min: 1 } } },
    { id: 'p_workshop', event: 'cw_p_workshop', with: 'contact', craft: 'smithing', diff: 2, cooldown: 24, when: { renown: { craft: 'smithing', min: 1 } } },
    { id: 'p_beast', event: 'cw_p_beast', with: 'rival', craft: 'beasts', diff: 3, cooldown: 12, when: { careerRival: { craft: 'beasts', min: -1 } } },
    { id: 'p_method', event: 'cw_p_method', with: 'rival', craft: 'beasts', diff: 3, cooldown: 20, when: { careerRival: { craft: 'beasts', max: -1 } } },
    { id: 'p_breeder', event: 'cw_p_breeder', with: 'contact', craft: 'beasts', diff: 2, cooldown: 20, when: { renown: { craft: 'beasts', min: 1 } } },
    { id: 'p_referral', event: 'cw_p_referral', with: 'client', craft: 'beasts', diff: 2, cooldown: 16, when: { renown: { craft: 'beasts', min: 1 } } },
    { id: 'p_expedition', event: 'cw_p_expedition', with: 'rival', craft: 'beasts', diff: 4, cooldown: 32, when: { careerRival: { craft: 'beasts', min: 1 } } },
    { id: 'p_finding', event: 'cw_p_finding', with: 'rival', craft: 'research', diff: 3, cooldown: 12, when: { careerRival: { craft: 'research', min: -1 } } },
    { id: 'p_priority', event: 'cw_p_priority', with: 'rival', craft: 'research', diff: 3, cooldown: 20, when: { careerRival: { craft: 'research', max: -1 } } },
    { id: 'p_publish', event: 'cw_p_publish', with: 'contact', craft: 'research', diff: 4, cooldown: 24, when: { renown: { craft: 'research', min: 2 } } },
    { id: 'p_archive', event: 'cw_p_archive', with: 'contact', craft: 'research', diff: 3, cooldown: 24, when: { renown: { craft: 'research', min: 1 } } },
    { id: 'p_sponsor', event: 'cw_p_sponsor', with: 'client', craft: 'research', diff: 3, cooldown: 24, when: { renown: { craft: 'research', min: 1 } } },
  ]),
];
