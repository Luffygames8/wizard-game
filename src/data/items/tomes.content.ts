import { content } from '../schemas';

/**
 * The tome library (roadmap §6.16). Studying a tome (study_tome) takes days and a check, keeps the book (it can still
 * be sold or donated), and does something: teaches a lost spell, a recipe or a blueprint, reveals a road, or deepens
 * research. Sold at bookshops (libraries and academies, by settlement tier), found in ruins and given by mentors.
 */
const tome = (id: string, name: string, rarity: 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary', value: number, desc: string,
  study: { days?: number; dc?: number; subject?: string; effects: unknown[] }, tags: string[] = []) =>
  ({ id, name, desc, kind: 'tome' as const, value, rarity, stack: false, tags: ['tome', ...tags], study: study as never });

export default content('item', [
  tome('codex_of_ember_crowns', 'Codex of Ember Crowns', 'rare', 420,
    'A fire-mage’s private codex, its pages warm to the touch. The last chapter teaches a spell no academy has taught for two hundred years.',
    { days: 14, dc: 14, subject: 'fire', effects: [{ op: 'learnSpell', spell: 'ember_crown' }] }, ['lost_knowledge']),
  tome('drowned_libram', 'The Drowned Libram', 'epic', 760,
    'Salt-stiff vellum recovered from a sunken temple. The script is old, the spell in it older.',
    { days: 21, dc: 16, subject: 'water', effects: [{ op: 'learnSpell', spell: 'tidebinders_oath' }] }, ['lost_knowledge']),
  tome('apothecary_folio', 'Apothecary’s Folio', 'uncommon', 90,
    'A guild apothecary’s handbook, with the clearhead recipe written out in full and underlined twice.',
    { days: 5, dc: 11, subject: 'alchemy', effects: [{ op: 'learnRecipe', recipe: 'clearhead_tonic' }] }, ['recipe_book']),
  tome('longsword_blueprints', 'Hammerdeep Longsword Blueprints', 'uncommon', 110,
    'Measured drawings of a knight’s longsword: tang, temper and the angle of the guard.',
    { days: 5, dc: 11, subject: 'smithing', effects: [{ op: 'learnBlueprint', template: 'knights_longsword' }] }, ['blueprint']),
  tome('masterwork_folio', 'Folio of the Signed Blade', 'rare', 380,
    'A master smith’s notes on folding, balance and the signature under the hilt.',
    { days: 10, dc: 14, subject: 'smithing', effects: [{ op: 'learnBlueprint', template: 'masterwork_longsword' }] }, ['blueprint']),
  tome('wand_makers_notes', 'Wand-maker’s Notes', 'uncommon', 100,
    'How to seat a mana-salt core in rowan without cracking it. Mostly warnings.',
    { days: 5, dc: 12, subject: 'smithing', effects: [{ op: 'learnBlueprint', template: 'rowan_wand' }] }, ['blueprint']),
  tome('atlas_of_the_high_peaks', 'Atlas of the High Peaks', 'uncommon', 80,
    'A climber’s atlas with every pass marked, including the road to the forge-city in the clouds.',
    { days: 3, dc: 10, subject: 'exploration', effects: [{ op: 'discover', location: 'anvilspire' }, { op: 'charXp', amount: 20, source: 'discovery' }] }, ['history']),
  tome('chronicle_of_kings', 'Chronicle of the Nine Kings', 'common', 35,
    'A court history of the heartland kings: wars, marriages and a great many lies.',
    { days: 4, dc: 9, subject: 'research', effects: [{ op: 'charXp', amount: 30, source: 'research' }] }, ['history']),
]);
