/** Childhood events (roadmap Phase 2): drawn by childhood actions from the `childhood` deck. Family, region and race decide which appear. */
import { content, type Effect } from '../schemas';
import { gold, morality, hp, sanity, CHA, MIG, INT, AGI, WIL } from '../world/heartlands/hl_helpers';

const attr = (id: string, amount = 1): Effect => ({ op: 'attr', id, amount }) as Effect;
const talent = (discipline: string): Effect => ({ op: 'revealTalent', discipline });
const xp = (amount: number, source = 'life'): Effect => ({ op: 'charXp', amount, source });
const child = { ageStage: ['early_child', 'child', 'youth', 'adolescent'] };
const D = ['childhood'];

export default content('event', [
  { id: 'ch_lost_purse', title: 'A Purse in the Mud', kind: 'social', decks: D, cond: child,
    text: 'Behind the well you find a little leather purse, heavy with coins. Everyone in the lane will have heard someone lost it.',
    choices: [
      { text: 'Find the owner', outcomes: [{ text: 'A flustered widow presses a honey-cake on you and tells the whole street.', effects: [morality(3), xp(15)] }] },
      { text: 'Keep it', outcomes: [{ text: 'Sweets for a month, and a small cold feeling.', effects: [gold(6), morality(-3)] }] },
    ] },
  { id: 'ch_noble_feast', title: 'The Long Table', kind: 'social', decks: D, cond: { all: [child, { familyClass: { min: 4 } }] },
    text: 'Your family hosts a feast. You are seated far down the table, between a duke\'s bored heir and the door to the library.',
    choices: [
      { text: 'Charm the duke\'s heir', check: { dc: 12, using: CHA }, outcomes: {
        success: [{ text: 'By dessert you are swapping secrets. A friendship in high places.', effects: [attr('charisma'), xp(20)] }],
        fail: [{ text: 'You knock over the gravy. The heir laughs at you, not with you.', effects: [sanity(-2)] }] } },
      { text: 'Slip away to the library', outcomes: [{ text: 'Star charts and an old grimoire nobody has opened in years.', effects: [attr('intellect'), talent('magic'), xp(20, 'study')] }] },
    ] },
  { id: 'ch_harvest', title: 'Harvest Festival', kind: 'social', decks: D, cond: { all: [child, { familyClass: { min: 1, max: 2 } }] },
    text: 'The last sheaf is in. There is wrestling on the green, and your grandmother is boiling something that smells of mint and copper.',
    choices: [
      { text: 'Enter the children\'s wrestling', check: { dc: 12, using: MIG }, outcomes: {
        success: [{ text: 'You win a ribbon and a reputation.', effects: [attr('might'), talent('martial')] }],
        fail: [{ text: 'Flat on your back, grinning anyway.', effects: [hp(-2), xp(10)] }] } },
      { text: 'Help grandmother with her brew', outcomes: [{ text: 'Mint, copper-root, a pinch of salt. She says you have the nose for it.', effects: [talent('alchemy'), xp(15, 'study')] }] },
    ] },
  { id: 'ch_hard_winter', title: 'The Hungry Winter', kind: 'social', decks: D, cond: { all: [child, { familyClass: { max: 0 } }] },
    text: 'The snow will not stop and the bread ran out two days ago. The baker\'s back door is never quite latched.',
    choices: [
      { text: 'Steal a loaf', check: { dc: 13, using: AGI }, outcomes: {
        success: [{ text: 'Warm bread under your coat. Your little sister eats first.', effects: [attr('agility'), morality(-2)] }],
        fail: [{ text: 'The baker\'s boy catches you. A bruise and a lecture.', effects: [hp(-4), morality(-1)] }] } },
      { text: 'Beg at the temple', outcomes: [{ text: 'The priests feed you, and one of them starts teaching you your letters.', effects: [talent('faith'), xp(15, 'study')] }] },
      { text: 'Go without', check: { dc: 12, using: WIL }, outcomes: {
        success: [{ text: 'Hunger teaches its own lessons. You do not break.', effects: [attr('willpower')] }],
        fail: [{ text: 'You fall ill before spring.', effects: [hp(-6)] }] } },
    ] },
  { id: 'ch_burgher_ledger', title: 'The Shop Ledger', kind: 'social', decks: D, cond: { all: [child, { familyClass: { min: 3, max: 3 } }] },
    text: 'Your parent leaves you minding the counter. The ledger does not add up, and a customer is trying to pay with a clipped coin.',
    choices: [
      { text: 'Find the error in the ledger', check: { dc: 12, using: INT }, outcomes: {
        success: [{ text: 'A missing carry, three pages back. Your parent looks at you differently after that.', effects: [attr('intellect'), talent('research')] }],
        fail: [{ text: 'You make it worse.', effects: [xp(5)] }] } },
      { text: 'Haggle with the customer', check: { dc: 12, using: CHA }, outcomes: {
        success: [{ text: 'He pays in full and buys a second thing.', effects: [gold(4), attr('charisma')] }],
        fail: [{ text: 'He walks off with the goods and the clipped coin is all you have.', effects: [gold(-2)] }] } },
    ] },
  { id: 'ch_strange_light', title: 'A Light in the Trees', kind: 'mystery', decks: D, cond: { ageStage: ['child', 'youth', 'adolescent'] },
    text: 'At dusk a cold blue light hangs between the trees, humming like a struck glass.',
    choices: [
      { text: 'Touch it', outcomes: [
        { weight: 2, text: 'It sinks into your palm. For a week, candles lean towards you.', effects: [talent('magic'), xp(40, 'discovery')] },
        { weight: 1, text: 'It bites like frost. You wake in your bed with no memory of the walk home.', effects: [sanity(-5), talent('magic')] }] },
      { text: 'Run home', outcomes: [{ text: 'Whatever it was, it does not follow.', effects: [] }] },
    ] },
  { id: 'ch_stray_beast', title: 'The Hurt Creature', kind: 'beast', decks: D, cond: child,
    text: 'A wounded animal lies in the ditch, too frightened to bite and too weak to flee.',
    choices: [
      { text: 'Tend it', outcomes: [{ text: 'It follows you for weeks once it can walk. Animals seem to trust you.', effects: [talent('bond'), morality(2), xp(20)] }] },
      { text: 'Leave it be', outcomes: [{ text: 'You think about it at night.', effects: [] }] },
    ] },
  { id: 'ch_bully', title: 'The Bully', kind: 'social', decks: D, cond: { ageStage: ['child', 'youth'] },
    text: 'A bigger child has been taking everyone\'s lunch. Today it is your turn.',
    choices: [
      { text: 'Fight back', check: { dc: 13, using: MIG }, outcomes: {
        success: [{ text: 'A bloody nose, and not yours. The lane is quieter after that.', effects: [attr('might'), talent('martial')] }],
        fail: [{ text: 'You lose, badly, but everyone saw you stand up.', effects: [hp(-5), attr('willpower')] }] } },
      { text: 'Talk your way out', check: { dc: 13, using: CHA }, outcomes: {
        success: [{ text: 'By the end the bully is sharing your lunch.', effects: [attr('charisma')] }],
        fail: [{ text: 'You lose the lunch and your dignity.', effects: [sanity(-2)] }] } },
    ] },
  { id: 'ch_forge_sparks', title: 'Sparks at the Forge', kind: 'class', decks: D, cond: { all: [child, { region: 'ironpeaks' }] },
    text: 'The village smith lets children pump the bellows for a copper. The iron sings when it is struck right.',
    choices: [{ text: 'Ask to strike it yourself', outcomes: [{ text: 'Your first nail is crooked. Your second is not.', effects: [talent('smithing'), attr('might'), xp(20, 'training')] }] }] },
  { id: 'ch_ossuary', title: 'Counting the Bones', kind: 'mystery', decks: D, cond: { all: [child, { realm: 'underworld' }] },
    text: 'In the Underworld children are set to tally the ossuary. One skull keeps turning to watch you.',
    choices: [
      { text: 'Talk to it', outcomes: [{ text: 'It answers. It knows a great many things about the old kings.', effects: [talent('research'), sanity(-3), xp(30, 'discovery')] }] },
      { text: 'Turn it to the wall', outcomes: [{ text: 'It is patient. It will be there when you are older.', effects: [attr('willpower')] }] },
    ] },
]);
