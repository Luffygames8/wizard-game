import { content, type Effect, type CheckSource } from '../../schemas';

const gold = (amount: number): Effect => ({ op: 'gold', amount });
const meter = (id: string, amount: number): Effect => ({ op: 'meter', id, amount });
const xp = (amount: number): Effect => ({ op: 'charXp', amount } as Effect);
const INT: CheckSource[] = [{ attr: 'intellect' }];
const CHA: CheckSource[] = [{ attr: 'charisma' }];
const MIG: CheckSource[] = [{ attr: 'might' }];

/** Local events for the two great cities (roadmap §6.19): Aetherfall (magic, alchemy) and Anvilspire (martial, smithing). */
export default content('event', [
  // ---------------------------------------------------------------- Aetherfall
  { id: 'af_spire_lecture', title: 'A Lecture on the Spire Steps', kind: 'social', decks: ['aetherfall'],
    text: 'An archmage is lecturing from the steps of the Spire to anyone who stops. Half the crowd are students; the other half are pickpockets.',
    choices: [
      { text: 'Listen closely', check: { dc: 12, using: INT }, outcomes: {
        success: [{ text: 'You follow every turn of the argument and ask the question that ends it.', effects: [meter('prestige', 2), meter('fame', 1)] }],
        fail: [{ text: 'You follow most of it. Your purse is lighter afterwards.', effects: [gold(-5)] }] } },
      { text: 'Keep walking', outcomes: [{ text: 'There will be another lecture tomorrow. There always is.', effects: [] }] },
    ] },
  { id: 'af_alembic_fire', title: 'Fire on Alembic Row', kind: 'social', decks: ['aetherfall'], rarity: 'uncommon',
    text: 'A still has burst on Alembic Row and green fire is climbing the shop fronts. The alchemists are shouting at each other about what not to throw on it.',
    choices: [
      { text: 'Help smother it with sand', check: { dc: 13, using: MIG }, outcomes: {
        success: [{ text: 'The fire dies. Three shopkeepers owe you, and say so.', effects: [meter('fame', 2), gold(15)] }],
        fail: [{ text: 'You get it out, and your eyebrows with it.', effects: [{ op: 'res', id: 'health', amount: -6 }, meter('fame', 1)] }] } },
      { text: 'Tell them what the fire is', check: { dc: 14, using: INT }, outcomes: {
        success: [{ text: 'Salt, not water. They listen. It goes out at once.', effects: [meter('prestige', 3)] }],
        fail: [{ text: 'You are wrong about the reagent, and loudly.', effects: [meter('prestige', -1)] }] } },
    ] },
  { id: 'af_library_bargain', title: 'The Bindery Auction', kind: 'merchant', decks: ['aetherfall'],
    text: 'A dead scholar’s books are being auctioned in a back room. The bidding is quiet, polite and vicious.',
    choices: [
      { text: 'Bid on a box of notes (40 gold)', cost: [gold(-40)], outcomes: [{ weight: 2, text: 'Mostly shopping lists. One page of real insight.', effects: [xp(40)] }, { weight: 1, text: 'A treatise in a hand you know from your own teachers.', effects: [{ op: 'item', id: 'old_tome', qty: 1 }] }] },
      { text: 'Watch who buys what', check: { dc: 11, using: CHA }, outcomes: {
        success: [{ text: 'You learn more about the city’s politics in an hour than in a year.', effects: [meter('influence', 2)] }],
        fail: [{ text: 'Nobody says anything interesting.', effects: [] }] } },
    ] },
  { id: 'af_archmage_errand', title: 'An Archmage’s Errand', kind: 'social', decks: ['aetherfall'], rarity: 'uncommon',
    text: 'A harried apprentice begs you to carry a sealed vial to the far side of the city before it warms up.',
    choices: [
      { text: 'Run it across the city', check: { dc: 12, using: [{ attr: 'agility' }] }, outcomes: {
        success: [{ text: 'It arrives cold. The archmage nods at you, which in Aetherfall is a great deal.', effects: [gold(25), meter('prestige', 2)] }],
        fail: [{ text: 'It arrives warm. Nobody says what it was.', effects: [gold(5)] }] } },
      { text: 'Decline', outcomes: [{ text: 'The apprentice runs off, close to tears.', effects: [] }] },
    ] },
  // ---------------------------------------------------------------- Anvilspire
  { id: 'as_forge_bell', title: 'The Forge Bell', kind: 'social', decks: ['anvilspire'],
    text: 'The great bell of the guild forge rings at noon, and every hammer in the city stops for one breath.',
    choices: [
      { text: 'Stop with them', outcomes: [{ text: 'A dwarf beside you nods. You are not a stranger here any more.', effects: [meter('honor', 1), { op: 'res', id: 'sanity', amount: 3 }] }] },
      { text: 'Use the quiet to bargain', check: { dc: 12, using: CHA }, outcomes: {
        success: [{ text: 'A smith sells you iron at noon prices.', effects: [{ op: 'material', id: 'iron', qty: 2 }] }],
        fail: [{ text: 'Everyone stares. You have broken something older than you.', effects: [meter('honor', -1)] }] } },
    ] },
  { id: 'as_proving_ring', title: 'The Proving Ring', kind: 'combat', decks: ['anvilspire'],
    text: 'Soldiers of the Sword Order spar in a chalk ring in the market. A sergeant points at you.',
    choices: [
      { text: 'Step into the ring', check: { dc: 13, using: MIG }, outcomes: {
        success: [{ text: 'You hold your ground for three bouts and win the fourth.', effects: [meter('fame', 2), meter('honor', 2)] }],
        fail: [{ text: 'You lose, well. They buy you a drink anyway.', effects: [{ op: 'res', id: 'health', amount: -5 }, meter('honor', 1)] }] } },
      { text: 'Shake your head', outcomes: [{ text: 'They go back to hitting each other.', effects: [] }] },
    ] },
  { id: 'as_ore_rush', title: 'News from the Deep Seams', kind: 'rumor', decks: ['anvilspire'], rarity: 'uncommon',
    text: 'Word comes up from the mines: a new seam of silver-steel. Prices on the Ore Exchange are already moving.',
    choices: [
      { text: 'Buy before the price climbs (60 gold)', cost: [gold(-60)], outcomes: [{ weight: 2, text: 'You sell a week later at a good margin.', effects: [gold(95)] }, { weight: 1, text: 'The seam was thinner than they said.', effects: [gold(40)] }] },
      { text: 'Let others gamble', outcomes: [{ text: 'You keep your gold and your nerves.', effects: [] }] },
    ] },
  { id: 'as_masters_commission', title: 'A Master’s Commission', kind: 'merchant', decks: ['anvilspire'], rarity: 'uncommon',
    text: 'A master smith is looking for someone to test a new blade against an old one, in front of buyers.',
    choices: [
      { text: 'Test the blades', check: { dc: 12, using: [{ attr: 'might' }, { attr: 'agility' }] }, outcomes: {
        success: [{ text: 'The new blade wins. So do you: the master pays well.', effects: [gold(40), meter('fame', 1)] }],
        fail: [{ text: 'You nick the new blade. The master is not pleased, but pays something.', effects: [gold(10)] }] } },
      { text: 'Offer an opinion on the steel', check: { dc: 14, using: INT }, outcomes: {
        success: [{ text: 'You spot the flaw in the quench. The master hires you for an afternoon.', effects: [gold(30), { op: 'smithXp', amount: 15, source: 'event' } as Effect] }],
        fail: [{ text: 'You are politely shown out.', effects: [] }] } },
    ] },
]);
