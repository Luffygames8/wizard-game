/**
 * Conversation for the spatial prototype's Millbrook NPCs. The `spatial_talk` action draws from `talk:<npc id>`; an event is a
 * normal event (cooldown, `$npc`, relations). Talking gains almost nothing, and repeating it gains nothing (cooldown 6 seasons).
 */
import { content } from '../schemas';

const talk = (npc: string, title: string, text: string, listen: string, reply: string, rel = 1) => ({
  id: `sp_talk_${npc.replace(/^hl_/, '')}`, title, text, decks: [`talk:${npc}`], kind: 'npc' as const, cooldown: 6,
  choices: [
    { text: listen, outcomes: [{ text: reply, effects: [{ op: 'routineRel' as const, amount: rel }] }] },
    { text: 'Nod and move on', outcomes: [{ text: 'They return to what they were doing.', effects: [] }] },
  ],
});

export default content('event', [
  talk('hl_miller_odo', 'Odo Brakes, over the scales',
    'Odo weighs a sack of flour with the care of a man who has been cheated once and never forgotten it. "You want something, or just looking?"',
    'Ask how business is', '"Slow on the roads, steady in the square. Folk still need bread. They always do."'),
  talk('hl_reeve_hollis', 'The Reeve on her rounds',
    'Reeve Martha Hollis checks a ledger against the market stalls, one finger moving down the page. She does not look up until she is done.',
    'Ask what the town needs', '"Hands at harvest and a straight answer when I ask a question. You would be surprised how rare both are."'),
  talk('hl_herbalist_wren', 'Wren among the herbs',
    'Wren Ashby kneels between the rows, pinching leaves and muttering. A basket of cuttings sits beside her.',
    'Ask about the garden', '"Sage keeps, mint spreads, and rue is not for beginners. Come back at harvest if you want to learn the rest."'),
  talk('hl_tamer_bramble', 'Old Bramble on the green',
    'Old Bramble Kettering sits very still on a stump while something small and brown watches him from the grass.',
    'Ask about the creature', '"She is deciding whether you are worth knowing. Do not take it personally. It took her a year to decide about me."'),
  // ---- said only to the grown, once the hero has done them a turn
  { ...talk('hl_miller_odo', 'Odo, between sacks',
    '"You are tall enough to see the top shelf now. Do not tell me what is on it."',
    'Ask after the mill', '"Stones want dressing and I want a week of sleep. One of us will get it."'), id: 'sp_grown_miller_odo', cond: { all: [{ age: { min: 16 } }, { flag: 'outing:helped:odo' }] } },
  { ...talk('hl_reeve_hollis', 'The Reeve, sitting down for once',
    '"Grown, are you. Then you count in the town book now, and I shall expect opinions."',
    'Ask what she makes of the young ones', '"Louder than your year. Slightly."'), id: 'sp_grown_reeve_hollis', cond: { all: [{ age: { min: 16 } }, { flag: 'outing:helped:hollis' }] } },
  { ...talk('hl_herbalist_wren', 'Wren, sorting seed',
    '"People your age only come to me with cuts and broken hearts. Which is it?"',
    'Say you only came to talk', '"Hm." She moves the basket off the stool. That is as warm as it gets.'), id: 'sp_grown_herbalist_wren', cond: { all: [{ age: { min: 16 } }, { flag: 'outing:helped:wren' }] } },
  { ...talk('hl_tamer_bramble', 'Old Bramble, resting',
    '"Sit. My knees have opinions today and I would like to hear somebody else\'s."',
    'Tell him your news', 'He listens to all of it without once looking at you, which is how you know he is listening.'), id: 'sp_grown_tamer_bramble', cond: { all: [{ age: { min: 16 } }, { flag: 'outing:helped:bramble' }] } },
]);
