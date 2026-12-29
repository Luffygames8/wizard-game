/** Old ties (src/systems/outings/ties.ts): grown-up returns on a childhood spent about Millbrook. */
import { content } from '../schemas';
import type { Effect } from '../schemas';

type Choice = [say: string, reply: string, step?: string];
const out = (step: string): Effect => ({ op: 'outing', step } as unknown as Effect);
const scene = (id: string, title: string, text: string, choices: Choice[]) => ({
  id, title, text, decks: ['outing:scene'], kind: 'npc' as const,
  choices: choices.map(([say, reply, step]) => ({ text: say, outcomes: [{ text: reply, effects: step ? [out(step)] : [] }] })),
});
const tie = (key: string, title: string, text: string, a: [string, string], b: [string, string]) =>
  scene(`ou_tie_${key}`, title, text, [[a[0], a[1], `tie.${key}.a`], [b[0], b[1], `tie.${key}.b`], ['Another day', '"It has waited this long."']]);

export default content('event', [
  tie('odo', 'The child who heard the wheel', '"You were this high, and you heard that tooth before I did. I put something by from the season it would have cost me. Take it, or take an afternoon of what I know."',
    ['Take what he put by', 'It is in a flour bag, and so, for a week, is everything near it.'],
    ['Take the afternoon', 'He talks the whole time and lets you do the work. You notice what he notices, a little.']),
  tie('wren', 'The night flower, again', '"It is out again, and you are the only other person who has seen it. I can put you up a few draughts, or you can sit up and learn what it is for."',
    ['Take the draughts', 'She wraps three in dock leaves and does not ask what you do that you might need them.'],
    ['Sit up with her', 'Somewhere past midnight she starts telling you the things she does not write down.']),
  tie('hollis', 'A witness who was there', '"A buyer from downriver says the orchard line was always his. You stood by that wall as a child and told me what you saw. Will you say it again, to him?"',
    ['Say it and take the fee', 'The buyer goes home. Hollis counts the fee out twice and pays you the larger count by mistake, then lets it stand.'],
    ['Say it, and ask how he knew to doubt the deed', 'The Reeve pulls down three rolls and shows you how a false line gives itself away.']),
  tie('kid', 'She remembers you', 'A broad old nanny with one white ear shoves through the others and goes straight for your pocket. "She has not forgotten who brought her home," says Bramble. "Her fleece is yours by rights."',
    ['Sell the fleece', 'White-ear fleece fetches more than the rest. She watches it go without interest.'],
    ['Spend the day with the herd', 'Bramble says little and shows much. By dusk she lets you check her feet.']),
  tie('box', 'The millers’ claim', '"The tallies you turned up as a child settle who owes the mill for the low field. It comes to a tidy sum, and you are named in it."',
    ['Claim your part', 'Entirely legal, Hollis assures you, and faintly enjoyable.'],
    ['Strike your name off', 'Odo hears by noon. Neither he nor the Reeve mentions it, and both of them go on not mentioning it very warmly.']),
  tie('den', 'A grown-up idea, in a small place', 'Your classmate is sitting outside the den, which neither of you fits. "Willow crates. The valley ships everything in sacks and half of it arrives as porridge. I have the hands. I need somebody I would trust with a tin."',
    ['Go halves', '"Good. Your share goes under the root, where it cannot be spent by accident."'],
    ['Give them the start and ask nothing', 'They are quiet for a while, and then they give you what they had been saving for bad days, because now they will not need it.']),
  scene('ou_tie_share', 'Under the root', 'A knotted cloth with your share in it, and a chalk mark to show the crates went out whole.', [['Take your share', 'It clinks.', 'tie.share']]),
]);
