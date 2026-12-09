/**
 * The five core classes (§2.2). Stat blocks follow the §2.2 example shape (tune in Phase 4).
 * Class identity from the first hour: each class has its own power resource (mana / focus / bond / vigor / heat),
 * its own primary progress track (opened at rank 1 by systems/creation at run start: magic schools are opened by
 * learnSchool, the others are 'alchemy', 'tamer', 'martial', 'smithing'), its own starting kit and its own win path.
 *
 * Content ids referenced here that Phase 3 must provide (see systems/creation/NOTES.md):
 *   schools fire/water/earth/air · recipes healing_draught/stamina_tonic/antidote/mana_tonic ·
 *   ingredients emberroot/silverleaf/bloodmoss · beasts ash_hound/meadow_hawk/mossback_boar ·
 *   styles flowing_river/iron_mountain/gale_step · weapons iron_sword/smith_hammer · material iron ·
 *   titles (track = class id) listed in titleTrack.
 */
import { content } from '../schemas';

/** Cross-training caps (§2.2): Wizard → Martial Level 3; Swordsman → a T1 school at Adept; anyone → Alchemy Journeyman. */
export default content('class', [
  {
    id: 'wizard', name: 'Wizard',
    desc: 'A scholar of mana who bends the world through the magic schools. Fragile in body, formidable in mind.',
    powerSystem: 'magic', secondary: [],
    attrs: { might: 3, agility: 5, intellect: 9, willpower: 8, charisma: 5, luck: 5 },
    resources: { health: 60, stamina: 50, sanity: 70, mana: 100 },
    beastSlots: 1,
    strengths: ['High Sanity and Mana', 'Begins with one or two schools at Novice', 'Spells with uses outside combat'],
    weaknesses: ['Low Health', 'No martial training', 'Only one beast slot'],
    startEffects: [
      { op: 'random', options: [
        { weight: 3, effects: [{ op: 'learnSchool', school: 'fire', rank: 1 }] },
        { weight: 3, effects: [{ op: 'learnSchool', school: 'water', rank: 1 }] },
        { weight: 3, effects: [{ op: 'learnSchool', school: 'earth', rank: 1 }] },
        { weight: 3, effects: [{ op: 'learnSchool', school: 'air', rank: 1 }] },
        { weight: 1, effects: [{ op: 'learnSchool', school: 'fire', rank: 1 }, { op: 'learnSchool', school: 'air', rank: 1 }] },
        { weight: 1, effects: [{ op: 'learnSchool', school: 'water', rank: 1 }, { op: 'learnSchool', school: 'earth', rank: 1 }] },
      ] },
      { op: 'gold', amount: 20 },
    ],
    winPath: 'archmage',
    titleTrack: ['magus', 'high_magus', 'archmagus'],
    crossTrainCaps: { martial: 3, style: 2, alchemy: 2, smithing: 1, bond: 2, faith: 2 },
    art: { key: 'class_wizard', color: '#6a8cff', color2: '#2b2f6b' },
  },
  {
    id: 'alchemist', name: 'Alchemist',
    desc: 'A brewer of potions, poisons and bombs. Alchemists supply the whole party and grow rich if the lab does not explode first.',
    powerSystem: 'alchemy', secondary: [],
    attrs: { might: 4, agility: 6, intellect: 8, willpower: 6, charisma: 6, luck: 5 },
    resources: { health: 70, stamina: 60, sanity: 60, mana: 40, focus: 80 },
    beastSlots: 1,
    strengths: ['Knows four recipes and their ingredients', 'Starts with extra Gold', 'High Toxicity tolerance'],
    weaknesses: ['Weak in a fight', 'Toxicity and lab accidents'],
    startEffects: [
      { op: 'learnRecipe', recipe: 'healing_draught' },
      { op: 'learnRecipe', recipe: 'stamina_tonic' },
      { op: 'learnRecipe', recipe: 'antidote' },
      { op: 'learnRecipe', recipe: 'mana_tonic' },
      { op: 'ingredient', id: 'emberroot', qty: 3 },
      { op: 'ingredient', id: 'silverleaf', qty: 3 },
      { op: 'ingredient', id: 'bloodmoss', qty: 2 },
      { op: 'flag', id: 'toxicity_tolerance', value: 30 },
      { op: 'gold', amount: 80 },
    ],
    winPath: 'philosophers_stone',
    titleTrack: ['apothecary', 'master_alchemist', 'grand_alchemist'],
    crossTrainCaps: { magic: 2, martial: 2, style: 1, smithing: 2, bond: 2, faith: 2 },
    art: { key: 'class_alchemist', color: '#5fbf7a', color2: '#24503a' },
  },
  {
    id: 'beast_tamer', name: 'Beast Tamer',
    desc: 'A companion of beasts who fights through a pack. Six beast slots and a sense for what animals will do.',
    powerSystem: 'bond', secondary: [],
    attrs: { might: 5, agility: 7, intellect: 5, willpower: 7, charisma: 6, luck: 5 },
    resources: { health: 80, stamina: 70, sanity: 60, mana: 30, bond: 100 },
    beastSlots: 6,
    strengths: ['Six beast slots', 'A starter beast', 'Beast-sense: exact odds on beast checks'],
    weaknesses: ['Weak alone in a fight', 'Feeding a pack is expensive'],
    startEffects: [
      { op: 'random', options: [
        { weight: 1, effects: [{ op: 'beast', id: 'ash_hound', bond: 2 }] },
        { weight: 1, effects: [{ op: 'beast', id: 'meadow_hawk', bond: 2 }] },
        { weight: 1, effects: [{ op: 'beast', id: 'mossback_boar', bond: 2 }] },
      ] },
      { op: 'flag', id: 'beast_sense' },
      { op: 'gold', amount: 15 },
    ],
    winPath: 'primordial_bond',
    titleTrack: ['handler', 'beastmaster', 'primordial_warden'],
    crossTrainCaps: { magic: 2, martial: 2, style: 2, alchemy: 2, smithing: 1, faith: 2 },
    art: { key: 'class_beast_tamer', color: '#c9a04a', color2: '#4a3a1a' },
  },
  {
    id: 'swordsman', name: 'Swordsman',
    desc: 'A cultivator of steel and spirit, climbing the ten Martial Levels toward Sword Saint.',
    powerSystem: 'martial', secondary: ['style'],
    attrs: { might: 9, agility: 8, intellect: 4, willpower: 6, charisma: 5, luck: 5 },
    resources: { health: 110, stamina: 90, sanity: 50, vigor: 60, mana: 10 },
    beastSlots: 1,
    strengths: ['High Health and Stamina', 'Martial Level 1 and one style', 'A good sword'],
    weaknesses: ['No magic at the start', 'Low Sanity'],
    startEffects: [
      { op: 'random', options: [
        { weight: 1, effects: [{ op: 'learnStyle', style: 'flowing_river' }] },
        { weight: 1, effects: [{ op: 'learnStyle', style: 'iron_mountain' }] },
        { weight: 1, effects: [{ op: 'learnStyle', style: 'gale_step' }] },
      ] },
      { op: 'weapon', id: 'iron_sword' },
      { op: 'gold', amount: 25 },
    ],
    winPath: 'sword_saint',
    titleTrack: ['blade', 'sword_master', 'sword_saint'],
    crossTrainCaps: { magic: 3, alchemy: 2, smithing: 2, bond: 2, faith: 2 },
    art: { key: 'class_swordsman', color: '#d0d4dc', color2: '#5a2020' },
  },
  {
    id: 'blacksmith', name: 'Blacksmith',
    desc: 'A master of metal and fire, and the only class that forges Unique weapons. The forge is home, and a heavy one.',
    powerSystem: 'smithing', secondary: [],
    attrs: { might: 9, agility: 4, intellect: 6, willpower: 7, charisma: 5, luck: 4 },
    resources: { health: 100, stamina: 80, sanity: 60, vigor: 30, heat: 60 },
    beastSlots: 1,
    strengths: ['Only class that forges Unique weapons', 'Owns a forge', 'Sturdy'],
    weaknesses: ['Forge upkeep ties you down', 'Slow early progress'],
    startEffects: [
      { op: 'flag', id: 'owns_forge' },
      { op: 'flag', id: 'forge', value: 1 }, // smithing reads flag "forge" (level); the forge stands where the hero starts
      { op: 'material', id: 'iron', qty: 6 },
      { op: 'weapon', id: 'smith_hammer' },
      { op: 'gold', amount: 30 },
    ],
    winPath: 'legendary_forging',
    titleTrack: ['journeyman_smith', 'mastersmith', 'legend_smith'],
    crossTrainCaps: { magic: 2, martial: 3, style: 2, alchemy: 2, bond: 2, faith: 2 },
    art: { key: 'class_blacksmith', color: '#ff8a3d', color2: '#3a2a22' },
  },
]);
