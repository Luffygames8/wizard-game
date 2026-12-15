/**
 * Achievements (roadmap §6.24, Phase 12). Checked once, on a finished life. They open things for later lives:
 * `grants` gives an unlock outright, `reveals` makes it discoverable (Legacy is then the optional last step),
 * `world` adds a discovery to every later world. Hidden ones show as unknown until earned. `progress` sums a run
 * stat over every life, so some are earned across many lives.
 */
import { content } from '../schemas';
import { anyLegendReached } from '../legends/kit';
export default content('achievement', [
  // ---------------------------------------------------------------- one life
  { id: 'ach_full_life', name: 'A Full Life', desc: 'Live to the age of 50.', cond: { age: { min: 50 } }, reveals: ['race_clanborn', 'race_goblin'] },
  { id: 'ach_learned', name: 'Learned', desc: 'Reach character level 15.', cond: { charLevel: { min: 15 } }, reveals: ['race_gnome', 'talent_dragon_dreamer'] },
  { id: 'ach_delver', name: 'Delver', desc: 'Clear three dungeons in one life.', cond: { stat: { id: 'dungeonsCleared', min: 3 } }, reveals: ['race_forged'] },
  { id: 'ach_beast_friend', name: 'Friend of Beasts', desc: 'Tame three beasts in one life.', cond: { stat: { id: 'beastsTamed', min: 3 } }, reveals: ['race_lizardfolk'] },
  { id: 'ach_wanderer', name: 'Wanderer', desc: 'Make forty journeys in one life.', cond: { stat: { id: 'travels', min: 40 } }, reveals: ['race_tidefolk', 'race_skyfolk'] },
  { id: 'ach_champion', name: 'Crowd Favourite', desc: 'Win ten arena bouts in one life.', cond: { stat: { id: 'arenaWins', min: 10 } }, reveals: ['race_giantkin', 'bg_clan_shieldbearer'] },
  { id: 'ach_founder', name: 'Founder', desc: 'Found an institution.', cond: { flag: 'founded' } },
  { id: 'ach_teacher', name: 'Teacher of Teachers', desc: 'Have three apprentices at once.', cond: { apprentices: { min: 3 } } },
  { id: 'ach_legend', name: 'Legend', desc: 'Secure a victory.', cond: { stat: { id: 'victories', min: 1 } } },
  // ---------------------------------------------------------------- hidden
  { id: 'ach_no_map', name: 'A Place on No Map', desc: 'Find a hidden dungeon.', hidden: true, cond: { stat: { id: 'hiddenFound', min: 1 } }, reveals: ['race_fae_touched'] },
  { id: 'ach_old_ways', name: 'The Old Ways', desc: 'Recover three pieces of ancient knowledge in one life.', hidden: true, cond: { stat: { id: 'ancientKnowledge', min: 3 } } },
  { id: 'ach_ember_eyes', name: 'Ember in the Eyes', desc: 'Awaken an innate mark of tier 4 or higher.', hidden: true, cond: { traitTier: { min: 4, awakened: true } }, reveals: ['race_hellborn'] },
  { id: 'ach_ashen', name: 'Walked Through Ash', desc: 'Complete the Ashen Rite.', hidden: true, cond: { pathDone: 'ashen_rite' }, grants: ['adv_ashen_pilgrim'] },
  { id: 'ach_dawn', name: 'Sworn to the Dawn', desc: 'Complete the Dawnsworn path.', hidden: true, cond: { pathDone: 'dawnsworn' } },
  { id: 'ach_doom_survivor', name: 'Saw the End Coming', desc: 'Walk three trials into a legendary threat.', hidden: true, cond: anyLegendReached(3) },
  // ---------------------------------------------------------------- across lives
  { id: 'ach_many_lives', name: 'Many Lives', desc: 'Live three lives.', progress: { stat: 'lives', target: 3 }, reveals: ['race_revenant', 'bg_gravewatch'] },
  { id: 'ach_deaths_door', name: 'Familiar with the Grave', desc: 'Live six lives.', hidden: true, progress: { stat: 'lives', target: 6 }, reveals: ['race_wight', 'race_ghoul', 'bg_risen_sentinel', 'bg_ossuary_scribe'] },
  { id: 'ach_dynasty_gold', name: 'A Fortune Across Generations', desc: 'Earn 20,000 gold over all your lives.', progress: { stat: 'goldEarned', target: 20000 } },
  { id: 'ach_old_roads', name: 'Every Road', desc: 'Make 300 journeys over all your lives.', progress: { stat: 'travels', target: 300 } },
]);
