/**
 * Power systems (§4). Ids and resource ids are FIXED conventions other systems rely on:
 *   magic/mana · martial/vigor · style (per-style mastery, uses vigor) · alchemy/focus · smithing/heat · bond/bond · faith/devotion
 * Rank index 0 is always "Untrained" (or the faith equivalent); classes open their primary track at rank 1.
 * rankCurve[r] is the XP multiplier for the step r → r+1 (XP needed = xpBase × rankCurve[r] × track mult).
 * Pacing (see systems/creation/pace.ts and its test): reaching the top of a primary system at a focused pace
 * (each regular source used about once a season) takes roughly 90–150 seasons, i.e. most of a 120–200 season life.
 * Sources named "tome"/"manual" are one-time sources (books, scrolls) and are excluded from the pacing estimate.
 */
import { content } from '../schemas';

export default content('powerSystem', [
  {
    id: 'magic', name: 'Magic', desc: 'Mana shaped through the thirty schools. Each school is mastered separately; higher tiers need far more study and bite back harder.',
    resource: { id: 'mana', name: 'Mana', color: '#6a8cff', regenPerSeason: 25, regenOnRest: 15 },
    scope: 'perSchool',
    ranks: ['Untrained', 'Novice', 'Apprentice', 'Adept', 'Expert', 'Master', 'Grandmaster', 'Archmage'],
    xpBase: 110, rankCurve: [0.5, 1, 1.6, 2.6, 4, 6, 8.5],
    breakthroughAt: [3, 4, 5, 6, 7],
    sources: [
      { id: 'study', name: 'Study', xp: 10, seasonCap: 20 },
      { id: 'practice', name: 'Practice', xp: 15, seasonCap: 30 },
      { id: 'combat', name: 'Combat use', xp: 20, seasonCap: 40 },
      { id: 'mentor', name: 'Mentor training', xp: 30, seasonCap: 40 },
      { id: 'contract', name: 'Contracts', xp: 20, seasonCap: 30 },
      { id: 'tome', name: 'Tomes and artifacts', xp: 60, seasonCap: 60 },
    ],
    crossTrainCap: 3,
  },
  {
    id: 'martial', name: 'Martial Level', desc: 'Body and spirit cultivation through the blade. Each level hardens the body; realms beyond Blade need a breakthrough.',
    resource: { id: 'vigor', name: 'Vigor', color: '#e0702a', regenPerSeason: 20, regenOnRest: 15 },
    scope: 'single',
    ranks: ['Untrained', 'Trainee I', 'Trainee II', 'Blade I', 'Blade II', 'Veteran I', 'Veteran II', 'Master I', 'Master II', 'Grandmaster', 'Sword Saint'],
    xpBase: 250, rankCurve: [0.5, 1, 1.5, 2.2, 3, 4, 5.2, 6.6, 8.2, 10],
    breakthroughAt: [3, 5, 7, 9, 10],
    sources: [
      { id: 'drill', name: 'Drills', xp: 10, seasonCap: 20 },
      { id: 'spar', name: 'Sparring', xp: 15, seasonCap: 30 },
      { id: 'combat', name: 'Real combat', xp: 25, seasonCap: 40 },
      { id: 'arena', name: 'Arena fights', xp: 25, seasonCap: 40 },
      { id: 'master', name: 'Master training', xp: 30, seasonCap: 40 },
      { id: 'manual', name: 'Manuals', xp: 50, seasonCap: 50 },
    ],
    crossTrainCap: 3,
  },
  {
    id: 'style', name: 'Style Mastery', desc: 'Mastery of one fighting style and its techniques. Styles are tied to a weapon type.',
    resource: { id: 'vigor', name: 'Vigor', color: '#e0702a', regenPerSeason: 0, regenOnRest: 0 },
    scope: 'perStyle',
    ranks: ['Untrained', 'Novice', 'Apprentice', 'Adept', 'Expert', 'Master'],
    xpBase: 120, rankCurve: [0.5, 1, 1.8, 2.8, 4.2],
    breakthroughAt: [5],
    sources: [
      { id: 'drill', name: 'Drills', xp: 10, seasonCap: 20 },
      { id: 'spar', name: 'Sparring', xp: 15, seasonCap: 30 },
      { id: 'combat', name: 'Real combat', xp: 20, seasonCap: 30 },
      { id: 'master', name: 'Master training', xp: 25, seasonCap: 30 },
      { id: 'manual', name: 'Manuals', xp: 40, seasonCap: 40 },
    ],
    crossTrainCap: 2,
  },
  {
    id: 'alchemy', name: 'Alchemy', desc: 'Ingredient lore, brewing and the dangerous art of experiment.',
    resource: { id: 'focus', name: 'Focus', color: '#5fbf7a', regenPerSeason: 20, regenOnRest: 15 },
    scope: 'single',
    ranks: ['Untrained', 'Novice', 'Journeyman', 'Adept', 'Expert', 'Master', 'Grandmaster', 'Grand Alchemist'],
    xpBase: 640, rankCurve: [0.5, 1, 1.6, 2.5, 3.6, 5, 7],
    breakthroughAt: [3, 5, 7],
    sources: [
      { id: 'brew', name: 'Brewing', xp: 10, seasonCap: 20 },
      { id: 'experiment', name: 'Experiments', xp: 20, seasonCap: 30 },
      { id: 'contract', name: 'Contracts and sales', xp: 20, seasonCap: 30 },
      { id: 'mentor', name: 'Mentor training', xp: 25, seasonCap: 30 },
      { id: 'discovery', name: 'Recipe discovery', xp: 30, seasonCap: 60 },
      { id: 'gather', name: 'Gathering', xp: 5, seasonCap: 10 },
      { id: 'transmute', name: 'Transmutation', xp: 20, seasonCap: 30 },
      { id: 'apothecary', name: 'Running a shop', xp: 10, seasonCap: 20 },
      { id: 'tome', name: 'Formularies', xp: 40, seasonCap: 40 },
    ],
    crossTrainCap: 2,
  },
  {
    id: 'smithing', name: 'Smithing', desc: 'Metal, fire and patience. The only path to forging Unique weapons. Slow to start.',
    resource: { id: 'heat', name: 'Forge Heat', color: '#ff8a3d', regenPerSeason: 20, regenOnRest: 10 },
    scope: 'single',
    ranks: ['Untrained', 'Novice', 'Journeyman', 'Adept', 'Expert', 'Master', 'Grandmaster', 'Legend-Smith'],
    xpBase: 440, rankCurve: [0.6, 1.4, 1.9, 2.6, 3.6, 5, 7],
    breakthroughAt: [3, 5, 7],
    sources: [
      { id: 'forge', name: 'Forging', xp: 10, seasonCap: 20 },
      { id: 'repair', name: 'Repairs', xp: 5, seasonCap: 10 },
      { id: 'commission', name: 'Commissions', xp: 25, seasonCap: 40 },
      { id: 'mentor', name: 'Mentor training', xp: 25, seasonCap: 30 },
      { id: 'masterpiece', name: 'Masterpieces', xp: 40, seasonCap: 40 },
      { id: 'manual', name: 'Smith manuals', xp: 40, seasonCap: 40 },
    ],
    crossTrainCap: 2,
  },
  {
    id: 'bond', name: 'Bond', desc: 'The Tamer\'s craft: reading, calming and leading beasts. Tamer rank rises through care, taming and battle at your beasts\' side.',
    resource: { id: 'bond', name: 'Bond', color: '#c9a04a', regenPerSeason: 20, regenOnRest: 15 },
    scope: 'single',
    ranks: ['Untrained', 'Herder', 'Handler', 'Keeper', 'Trainer', 'Beastmaster', 'Warden', 'Primordial Warden'],
    xpBase: 620, rankCurve: [0.5, 1, 1.5, 2.2, 3.2, 4.5, 6.2],
    breakthroughAt: [4, 7],
    sources: [
      { id: 'care', name: 'Care and feeding', xp: 8, seasonCap: 16 },
      { id: 'train', name: 'Beast training', xp: 12, seasonCap: 24 },
      { id: 'tame', name: 'Taming', xp: 30, seasonCap: 60 },
      { id: 'battle', name: 'Battle together', xp: 20, seasonCap: 40 },
      { id: 'evolve', name: 'Evolution', xp: 40, seasonCap: 40 },
      { id: 'lodge', name: 'Lodge lessons', xp: 20, seasonCap: 30 },
      { id: 'manual', name: 'Bestiaries', xp: 40, seasonCap: 40 },
    ],
    crossTrainCap: 2,
  },
  {
    id: 'faith', name: 'Faith', desc: 'Devotion to one deity, granted as miracles. Each deity is followed separately. (Cleric and Paladin; meta unlock.)',
    resource: { id: 'devotion', name: 'Devotion', color: '#f2e27a', regenPerSeason: 20, regenOnRest: 10 },
    scope: 'perDeity',
    ranks: ['Uninitiated', 'Acolyte', 'Devotee', 'Deacon', 'Priest', 'High Priest', 'Saint', 'Avatar'],
    xpBase: 500, rankCurve: [0.5, 1, 1.6, 2.4, 3.4, 4.8, 6.6],
    breakthroughAt: [3, 5, 7],
    sources: [
      { id: 'prayer', name: 'Prayer', xp: 8, seasonCap: 16 },
      { id: 'service', name: 'Temple service', xp: 15, seasonCap: 30 },
      { id: 'pilgrimage', name: 'Pilgrimage', xp: 30, seasonCap: 30 },
      { id: 'miracle', name: 'Miracles worked', xp: 25, seasonCap: 40 },
      { id: 'contract', name: 'Holy contracts', xp: 20, seasonCap: 30 },
      { id: 'tome', name: 'Scripture', xp: 40, seasonCap: 40 },
    ],
    crossTrainCap: 2,
  },
]);
