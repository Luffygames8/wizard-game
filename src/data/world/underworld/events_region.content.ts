import { content } from '../../schemas';
import { UNDEAD, LIVING, gold, pay, hp, sta, san, cor, fame, honor, infamy, moral, influence, piety, rep, court, flag, item, time, age, loot, fight, schoolXp, mend, SILVER, NERVE } from './uw';
import { anyLegendReached, legendOpen } from '../../legends/kit';

/** Region-wide Underworld events (decks "underworld" / "realm:underworld"), plus scheduled follow-ups. */
export default content('event', [
  {
    id: 'uw_rg_deep_marks_you', title: 'Marked by the Deep',
    text: 'You have walked among the dead long enough that they stop staring. Your shadow has gone a little grey. You have survived the Hollow Deep — so far.',
    decks: ['underworld'], kind: 'blessing', once: true, cond: { all: [LIVING, { seen: 'uw_dh_lantern_toll' }] },
    choices: [
      { text: 'Wear the grey with pride', outcomes: [{ text: 'Those who come back from the Deep are rare. People will hear of it.', effects: [{ op: 'feat', id: 'underworld_survivor' }, san(-3)] }] },
      { text: 'Scrub at the grey until it fades', outcomes: [{ text: 'It does not fade. But you have survived, and that counts.', effects: [{ op: 'feat', id: 'underworld_survivor' }, sta(-5)] }] },
    ],
  },
  {
    id: 'uw_rg_pale_court_courier', title: 'A Courier of the Pale Court',
    text: 'A skeletal courier in court livery hands you a folded bone-paper. "The Court has work for capable hands. Discreet hands. Paid hands."',
    decks: ['realm:underworld'], kind: 'guild', cond: { meter: { id: 'reputation', key: 'faction:pale_court', min: 0 } },
    choices: [
      { text: 'Read the offer', outcomes: [
        { weight: 1, text: 'An escort job for a Court lord, down to the river.', effects: [{ op: 'offerContract', contract: 'uw_c_escort_lord' }] },
        { weight: 1, text: 'A matter of a missing tithe of souls.', effects: [{ op: 'offerContract', contract: 'uw_c_missing_tithe' }] },
      ] },
      { text: 'Tip the courier and ask who sent him', cost: [gold(-5)], outcomes: [{ text: '"Chancellor Grey, of course. Everything comes from the Chancellor."', effects: [court(2), flag('uw_court_watched', true)] }] },
      { text: 'Refuse the Court\'s work', outcomes: [{ text: 'The courier bows and leaves. The Court has a long memory.', effects: [court(-3), honor(1)] }] },
    ],
  },
  {
    id: 'uw_rg_morrowen_omen', title: 'Morrowen\'s Moth',
    text: 'A pale moth the size of your hand lands on your wrist and folds its wings. The dead around you fall silent. It is Morrowen\'s sign.',
    decks: ['underworld'], kind: 'blessing', rarity: 'rare',
    choices: [
      { text: 'Bow your head and wait', outcomes: [{ text: 'It stays until you feel your death\'s outline, gently, like a cupped hand. Then it flies.', effects: [piety(12), san(8), mend(10)] }] },
      { text: 'Ask it a question', check: { dc: 16, using: NERVE, label: 'ask' },
        outcomes: { success: [{ text: 'Its wings show you a doorway. You understand which door your death will come through, and that you can keep it shut a while longer.', effects: [piety(8), flag('death_ward', 1)] }], fail: [{ text: 'It flies off. Gods do not answer questions, only patience.', effects: [] }] } },
      { text: 'Shoo it away', outcomes: [{ text: 'The dead nearby hiss. That was a goddess.', effects: [piety(-10), rep(-3)] }] },
    ],
  },
  {
    id: 'uw_rg_lich_shadow', title: 'The Ascendant\'s Shadow',
    text: 'The lanterns of the Deep flicker all at once. For a moment every shadow points the same way: toward a tower that should not be there.',
    decks: ['realm:underworld'], kind: 'calamity', cond: { all: [legendOpen('lich_ascendant'), anyLegendReached(1)] },
    choices: [
      { text: 'Follow the shadows to learn where it rises', check: { dc: 18, using: [{ school: 'divination' }, { school: 'necromancy' }, { attr: 'intellect' }], label: 'trace' },
        outcomes: { success: [{ text: 'You chart its pull. The Pale Court will want this, and so will anyone fighting the Ascendant.', effects: [court(5), flag('uw_lich_traced', true)] }], fail: [{ text: 'The shadows turn to look at you.', effects: [san(-12)] }] } },
      { text: 'Warn the Pale Court', outcomes: [{ text: 'The Court already knows. It thanks you anyway, which is unsettling.', effects: [court(3)] }] },
      { text: 'Feel its call', badge: 'Undead', show: UNDEAD, outcomes: [{ text: 'It promises the dead a world of their own. You feel your will bend toward it.', effects: [cor(6), san(-6)] }] },
    ],
  },
  {
    id: 'uw_rg_wandering_echo', title: 'A Wandering Echo',
    text: 'A shade in the armour of an old hero walks toward you, repeating the last words of a life. "Hold the line. Hold the line."',
    decks: ['underworld'], kind: 'mystery',
    choices: [
      { text: 'Hold the line with it', outcomes: [{ text: 'You stand with the echo against nothing at all for an hour. It fades content, and you feel steadier.', effects: [honor(3), san(5), time(1)] }] },
      { text: 'Strip its old armour', outcomes: [{ text: 'It does not fight. The armour is ancient and well made.', effects: [loot('loot_t3'), moral(-5), honor(-3)] }] },
      { text: 'Ask it which line', show: { spell: 'tag:speak_dead' }, badge: 'Speak Dead', outcomes: [{ text: 'It tells you of a battle a thousand years gone, and where the fallen left their swords.', effects: [loot('loot_t4'), schoolXp('*', 15)] }] },
    ],
  },
  {
    id: 'uw_rg_ghoul_hunger', title: 'The Hunger',
    text: 'The hunger comes on you as it does to every ghoul: a gnawing in the place your stomach used to be. If you do not feed it, it will feed itself on your mind.',
    decks: ['realm:underworld'], kind: 'curse', cond: { race: 'ghoul' },
    choices: [
      { text: 'Eat your rations', show: { item: 'rations' }, cost: [item('rations', -1)], outcomes: [{ text: 'Not what you crave. Enough.', effects: [] }] },
      { text: 'Buy grave-meat at the market (12 gold)', cost: [gold(-12)], outcomes: [{ text: 'Do not ask what it is. It tastes like peace.', effects: [san(5)] }] },
      { text: 'Starve it', check: { dc: 15, using: NERVE, label: 'will' },
        outcomes: { success: [{ text: 'The hunger slinks back into the dark, for now.', effects: [{ op: 'attr', id: 'willpower', amount: 1 }] }], fail: [{ text: 'You lose an hour, and wake with something in your teeth.', effects: [san(-12), moral(-5)] }] } },
    ],
  },
  {
    id: 'uw_rg_warm_blood', title: 'The Dead Draw Close',
    text: 'Wherever you go in the Deep, the dead drift nearer, drawn by your warmth like moths. Some just want to stand near it. Some want more.',
    decks: ['realm:underworld'], kind: 'social', cond: LIVING,
    choices: [
      { text: 'Let them warm their hands at you', outcomes: [{ text: 'They murmur thanks. It costs you some heat, but the dead remember kindness.', effects: [sta(-10), rep(4), moral(3)] }] },
      { text: 'Charge them for it', check: { dc: 13, using: SILVER, label: 'haggle' },
        outcomes: { success: [{ text: 'A copper a minute. You leave chilled and richer.', effects: [gold(20), sta(-12), moral(-2)] }], fail: [{ text: 'They take the warmth anyway, and do not pay.', effects: [sta(-15)] }] } },
      { text: 'Walk briskly away', outcomes: [{ text: 'They follow a few streets, then lose interest.', effects: [] }] },
    ],
  },
  {
    id: 'uw_rg_bone_dice', title: 'Bone Dice',
    text: 'A circle of revenants plays dice carved from their own knuckles. The stakes are years: of life, of unlife, of service.',
    decks: ['underworld'], kind: 'social',
    choices: [
      { text: 'Play for gold (20 gold)', cost: [gold(-20)], check: { dc: 15, using: [{ attr: 'luck' }, { school: 'fate' }], label: 'dice' },
        outcomes: { crit: [{ text: 'Snake-eyes on every throw. They accuse you of nothing, out of respect.', effects: [gold(60)] }], success: [{ text: 'You double your stake.', effects: [gold(40)] }], fail: [{ text: 'The bones are not on your side.', effects: [] }] } },
      { text: 'Stake a year of your life', badge: 'Living', show: LIVING, check: { dc: 15, using: [{ attr: 'luck' }, { school: 'fate' }], label: 'dice' },
        outcomes: { success: [{ text: 'They pay in old gold for the thrill of it.', effects: [gold(80)] }], fail: [{ text: 'The winner breathes in. You feel a year leave.', effects: [age(4)] }] } },
      { text: 'Stake a year of service', badge: 'Undead', show: UNDEAD, check: { dc: 15, using: [{ attr: 'luck' }, { school: 'fate' }], label: 'dice' },
        outcomes: { success: [{ text: 'A revenant now owes you a year. He will fight for your name in the Court.', effects: [influence(5), court(3)] }], fail: [{ text: 'You owe a season of labour to a bonewright.', effects: [time(4), gold(10)] }] } },
      { text: 'Watch', outcomes: [{ text: 'You learn which revenant cheats. All of them.', effects: [] }] },
    ],
  },
  // ---- scheduled follow-up (never drawn at random)
  {
    id: 'uw_rg_buried_coin', title: 'The Dead Man\'s Savings',
    text: 'You remember the dead voice in the Temple of the Quiet Hour, and the place it named: under the third stone of a well, wherever you next find one.',
    decks: ['uw:scheduled'], kind: 'loot', cond: { flag: 'uw_buried_coin' },
    choices: [
      { text: 'Dig', cost: [time(1)], outcomes: [{ weight: 3, text: 'A clay jar of coins, exactly where he said.', effects: [gold(40), { op: 'unflag', id: 'uw_buried_coin' }] }, { weight: 1, text: 'Someone dug here first.', effects: [{ op: 'unflag', id: 'uw_buried_coin' }] }] },
      { text: 'Give it to the temple', outcomes: [{ text: 'You send word to the priests. Morrowen approves of honest dead money.', effects: [piety(6), { op: 'unflag', id: 'uw_buried_coin' }] }] },
    ],
  },
]);
