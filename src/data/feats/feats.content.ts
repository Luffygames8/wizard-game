import { content } from '../schemas';
import type { Cond } from '../schemas';

/**
 * Feats (§12). Fame by tier: Minor 5 · Notable 15 · Great 40 · Legendary 100.
 * The 7 example feats live in `src/data/standing/feats.content.ts` (made_a_name, knighted, beloved, paragon,
 * dread_name, jailbreak, crowned); this file holds the rest.
 *
 * Feats with a `trigger` are auto-granted by the standing system after actions/seasons. Feats without one are
 * granted by `{ op: 'feat', id }` from other systems or content:
 *   - arena system: `arena_champion` (champion bout won), `royal_tournament` (tournament won)
 *   - dungeons: `Dungeon.firstClearFeat` → `dungeon_delver` (tiers I–III) or `deep_delver` (tiers IV–VI)
 *   - institutions: `academy_graduate` on graduation (it also triggers from flag `graduated`)
 *   - events/chains: `city_saved`, `recipe_discovered`, `lord_toppled`, `underworld_survivor`, `calamity_stopped`
 * Every build has several reachable Great feats and at least one class-specific Legendary feat, so Seasoned
 * Adventurer (3 Great) and Hero/Infamous (1 Legendary) are reachable without winning the run first.
 */
const won = (...enemies: string[]): Cond => ({
  flagIs: { id: 'combat:last', value: 'won' },
  any: enemies.map(e => ({ flagIs: { id: 'combat:last_enemy', value: e } })),
});
const UNDEAD = ['revenant', 'wight', 'ghoul'];
const DEITIES = ['solenne', 'morrowen', 'verdana', 'ferrum'];
const GUILDS = [
  'adventurers_guild', 'mages_conclave', 'blademasters_hall', 'beastmasters_lodge', 'alchemists_circle',
  'smiths_forge', 'merchants_consortium', 'shadowhand', 'order_of_dawn', 'necromancers_court',
];
const REGIONS = ['heartlands', 'northmarch', 'sylvara', 'ironpeaks', 'tidelands', 'underworld'];

export default content('feat', [
  // ------------------------------------------------------------ combat & monsters
  {
    id: 'first_blood', name: 'First Blood', desc: 'You won your first real fight. Your hands shook afterwards; they will shake less next time.',
    tier: 'minor', trigger: { flagIs: { id: 'combat:last', value: 'won' } }, legacy: 1,
  },
  {
    id: 'named_slayer', name: 'Named Slayer', desc: 'You brought down a monster with a name of its own, and bards started taking notes.',
    tier: 'great', trigger: won('sea_serpent', 'ogre_warlord', 'lich_acolyte', 'wyvern', 'void_spawn', 'young_dragon', 'death_knight'),
    rewards: [{ op: 'meter', id: 'reputation', key: '$region', amount: 8 }], legacy: 8,
  },
  {
    id: 'dragonslayer', name: 'Dragonslayer', desc: 'A dragon lies dead and you are still standing. Every hoard-keeper in the world now knows your scent.',
    tier: 'legendary', trigger: won('young_dragon'),
    rewards: [{ op: 'meter', id: 'prestige', amount: 25 }, { op: 'meter', id: 'reputation', key: '$region', amount: 15 }], legacy: 20,
  },
  {
    id: 'city_saved', name: 'Shield of the City', desc: 'When the raiders came, you held the gate. A city owes you its roofs and its children.',
    tier: 'great', rewards: [{ op: 'meter', id: 'reputation', key: '$region', amount: 20 }, { op: 'meter', id: 'honor', amount: 5 }], legacy: 10,
  },
  {
    id: 'lord_toppled', name: 'Lord Toppled', desc: 'A lord who thought himself untouchable learned otherwise, by your hand.',
    tier: 'great', trigger: { any: REGIONS.map(r => ({ flag: `conquered:${r}` })) },
    rewards: [{ op: 'meter', id: 'influence', amount: 15 }], legacy: 10,
  },
  // ------------------------------------------------------------ arena
  {
    id: 'crowd_favorite', name: 'Crowd Favorite', desc: 'The Gold bracket. The stands chant your name before you have drawn steel.',
    tier: 'notable', trigger: { arenaBracket: { min: 'gold' } }, legacy: 4,
  },
  {
    id: 'arena_champion', name: 'Champion of the Colosseum', desc: 'You took the title in the Grand Colosseum. Now everyone with a blade wants it from you.',
    tier: 'great', rewards: [{ op: 'meter', id: 'prestige', amount: 10 }], legacy: 12,
  },
  {
    id: 'royal_tournament', name: 'Victor of the Royal Tournament', desc: 'Pennants, lances and a king\'s laurel, and the laurel is yours.',
    tier: 'great', rewards: [{ op: 'meter', id: 'prestige', amount: 15 }, { op: 'meter', id: 'honor', amount: 3 }], legacy: 10,
  },
  // ------------------------------------------------------------ dungeons & the underworld
  {
    id: 'dungeon_delver', name: 'Dungeon Delver', desc: 'You went down into the dark, killed what lived there, and walked out with its gold.',
    tier: 'notable', legacy: 5,
  },
  {
    id: 'deep_delver', name: 'Deep Delver', desc: 'You cleared a deep place: one of the old holes the maps mark only with a skull.',
    tier: 'great', rewards: [{ op: 'meter', id: 'prestige', amount: 10 }], legacy: 12,
  },
  {
    id: 'crossed_the_veil', name: 'Crossed the Veil', desc: 'You walked into the land of the dead with a heartbeat. The ghouls sniffed and let you pass.',
    tier: 'minor', trigger: { realm: 'underworld', not: { race: UNDEAD } }, legacy: 2,
  },
  {
    id: 'underworld_survivor', name: 'Underworld Survivor', desc: 'You reached the River of Ash alive. Few living feet have touched those banks.',
    tier: 'great', trigger: { location: 'river_of_ash', not: { race: UNDEAD } },
    rewards: [{ op: 'meter', id: 'infamy', amount: 3 }], legacy: 12,
  },
  // ------------------------------------------------------------ magic
  {
    id: 'spell_expert', name: 'Spellwright', desc: 'Expert in a school of magic. Your spells no longer fizzle; they answer.',
    tier: 'notable', trigger: { anySchool: { rank: 4 } }, legacy: 4,
  },
  {
    id: 'deep_arts', name: 'Master of the Deep Arts', desc: 'Expert in one of the deep schools, where most students go mad or quit.',
    tier: 'great', trigger: { anySchool: { tier: 3, rank: 4 } }, rewards: [{ op: 'meter', id: 'prestige', amount: 10 }], legacy: 8,
  },
  {
    id: 'arcane_grandmaster', name: 'Arcane Grandmaster', desc: 'Grandmaster of a deep school. Academies argue over whose portrait of you hangs higher.',
    tier: 'legendary', trigger: { anySchool: { tier: 3, rank: 6 } }, rewards: [{ op: 'meter', id: 'prestige', amount: 30 }], legacy: 20,
  },
  // ------------------------------------------------------------ martial
  {
    id: 'martial_veteran', name: 'Veteran of the Blade', desc: 'Martial Level 5. You read a fight before it starts.',
    tier: 'notable', trigger: { martialLevel: { min: 5 } }, legacy: 4,
  },
  {
    id: 'martial_master', name: 'Martial Master', desc: 'Martial Level 7. Duelists study your footwork from the gallery.',
    tier: 'great', trigger: { martialLevel: { min: 7 } }, rewards: [{ op: 'meter', id: 'honor', amount: 3 }], legacy: 8,
  },
  {
    id: 'martial_grandmaster', name: 'Grandmaster of War', desc: 'Martial Level 9. One step short of sainthood, and the step is the hardest.',
    tier: 'legendary', trigger: { martialLevel: { min: 9 } }, rewards: [{ op: 'meter', id: 'prestige', amount: 30 }], legacy: 20,
  },
  // ------------------------------------------------------------ smithing & weapons
  {
    id: 'expert_smith', name: 'Expert Smith', desc: 'Your hammer has a voice now. Other smiths can tell your work by the ring of it.',
    tier: 'notable', trigger: { smithRank: { min: 4 } }, legacy: 4,
  },
  {
    id: 'forge_master', name: 'Master of the Forge', desc: 'Master rank at the anvil. Lords wait a season for your commissions and do not complain.',
    tier: 'great', trigger: { smithRank: { min: 5 } }, rewards: [{ op: 'meter', id: 'prestige', amount: 10 }], legacy: 8,
  },
  {
    id: 'unique_forged', name: 'One of a Kind', desc: 'You bear a Unique weapon: a blade with a name, a temper and a story.',
    tier: 'great', trigger: { weaponGrade: 'unique' }, legacy: 8,
  },
  {
    id: 'ancient_bearer', name: 'Bearer of the Ancient', desc: 'An Ancient weapon rests in your hand. It remembers older wars than yours.',
    tier: 'great', trigger: { weaponGrade: 'ancient' }, rewards: [{ op: 'meter', id: 'prestige', amount: 10 }], legacy: 10,
  },
  {
    id: 'legend_wrought', name: 'Legend-Wrought', desc: 'You wield a Legendary weapon. Songs will remember it after they forget you.',
    tier: 'legendary', trigger: { weaponGrade: 'legendary' }, rewards: [{ op: 'meter', id: 'prestige', amount: 25 }], legacy: 20,
  },
  // ------------------------------------------------------------ alchemy
  {
    id: 'recipe_discovered', name: 'New Formula', desc: 'You brewed something no book describes, and it did not kill you.',
    tier: 'notable', trigger: { stat: { id: 'recipesDiscovered', min: 1 } }, rewards: [{ op: 'meter', id: 'prestige', amount: 5 }], legacy: 4,
  },
  {
    id: 'expert_alchemist', name: 'Expert Alchemist', desc: 'Expert rank at the cauldron. Your remedies sell before they cool.',
    tier: 'notable', trigger: { alchemyRank: { min: 4 } }, legacy: 4,
  },
  {
    id: 'transmuter', name: 'Transmuter', desc: 'Master rank. Lead blushes toward gold when you look at it.',
    tier: 'great', trigger: { alchemyRank: { min: 5 } }, rewards: [{ op: 'meter', id: 'prestige', amount: 10 }], legacy: 8,
  },
  {
    id: 'grand_work', name: 'The Grand Work Begun', desc: 'Grandmaster of alchemy. The Stone and the Elixir are no longer myths to you; they are recipes.',
    tier: 'legendary', trigger: { alchemyRank: { min: 6 } }, rewards: [{ op: 'meter', id: 'prestige', amount: 30 }], legacy: 20,
  },
  // ------------------------------------------------------------ beasts
  {
    id: 'pack_leader', name: 'Pack Leader', desc: 'Three beasts follow you, one of them rare, and they follow as a pack. Room for one more.',
    tier: 'notable', trigger: { beastCount: { min: 3 }, beast: { rarity: 'rare' } }, rewards: [{ op: 'slotsMod', amount: 1 }], legacy: 5,
  },
  {
    id: 'epic_tamed', name: 'Epic Bond', desc: 'An Epic beast answers to you. Villagers lock their doors when you walk it through town.',
    tier: 'great', trigger: { beast: { rarity: 'epic' } }, legacy: 8,
  },
  {
    id: 'myth_tamer', name: 'Myth-Tamer', desc: 'A beast out of old stories walks at your heel.',
    tier: 'great', trigger: { beast: { rarity: 'mythic' } }, rewards: [{ op: 'meter', id: 'prestige', amount: 10 }], legacy: 10,
  },
  {
    id: 'legend_tamer', name: 'Tamer of Legends', desc: 'A Legendary beast chose you. Kings would trade crowns for that bond.',
    tier: 'legendary', trigger: { beast: { rarity: 'legendary' } }, rewards: [{ op: 'meter', id: 'prestige', amount: 25 }], legacy: 20,
  },
  // ------------------------------------------------------------ institutions & people
  {
    id: 'academy_graduate', name: 'Graduate', desc: 'Robes, a scroll and a seal. Doors open now that were bolted before.',
    tier: 'notable', trigger: { flag: 'graduated' }, legacy: 4,
  },
  {
    id: 'guild_veteran', name: 'Guild Veteran', desc: 'Rank 4 in your guild. Juniors fetch your ale; seniors ask your opinion.',
    tier: 'notable', trigger: { guild: { rank: 4 } }, legacy: 4,
  },
  {
    id: 'guildmaster', name: 'Guildmaster', desc: 'You lead a guild. Its coffers, its feuds and its dead are yours now.',
    tier: 'great', trigger: { any: GUILDS.map(g => ({ flag: `guild_leader:${g}` })) },
    rewards: [{ op: 'meter', id: 'influence', amount: 10 }], legacy: 10,
  },
  {
    id: 'sworn_bond', name: 'Sworn Bond', desc: 'Someone has sworn to stand with you to the end, and meant it.',
    tier: 'notable', trigger: { relTier: { min: 'sworn_ally' } }, rewards: [{ op: 'meter', id: 'honor', amount: 3 }], legacy: 4,
  },
  {
    id: 'apprentice_master', name: 'Master of Students', desc: 'Three apprentices call you master. Your knowledge will outlive you.',
    tier: 'great', trigger: { apprentices: { min: 3 } }, rewards: [{ op: 'meter', id: 'prestige', amount: 10 }], legacy: 10,
  },
  {
    id: 'founder', name: 'Founder', desc: 'You founded a school of your own. Your name is carved over its door.',
    tier: 'great', trigger: { flag: 'founded' }, rewards: [{ op: 'meter', id: 'prestige', amount: 10 }], legacy: 12,
  },
  // ------------------------------------------------------------ standing, faith & fortune
  {
    id: 'ducal_coronet', name: 'The Ducal Coronet', desc: 'A duchy, an army and a seat on the royal council. The throne is in sight.',
    tier: 'great', trigger: { nobleRank: { min: 'duke' } }, legacy: 12,
  },
  {
    id: 'chosen_of_the_gods', name: 'Chosen of the Gods', desc: 'A god has turned its full gaze on you. Temples ring their bells as you pass.',
    tier: 'great', trigger: { any: DEITIES.map(d => ({ meter: { id: 'piety', key: d, min: 90 } })) },
    rewards: [{ op: 'meter', id: 'morality', amount: 5 }], legacy: 10,
  },
  {
    id: 'gilded', name: 'Gilded', desc: 'Two thousand gold in your coffers. Moneylenders bow; thieves take notes.',
    tier: 'notable', trigger: { gold: { min: 2000 } }, legacy: 3,
  },
  {
    id: 'oathbreaker', name: 'Oathbreaker', desc: 'Your word is worth less than the breath that carries it. Everyone knows it.',
    tier: 'notable', hidden: true, trigger: { meter: { id: 'honor', max: -60 } },
    rewards: [{ op: 'meter', id: 'prestige', amount: -10 }], legacy: 2,
  },
  {
    id: 'last_bastion', name: 'Last Bastion', desc: 'You held out when the Calamity was three-quarters come. (No longer earnable: the Calamity is gone.)',
    tier: 'notable', hidden: true, rewards: [{ op: 'meter', id: 'honor', amount: 3 }], legacy: 5,
  },
  {
    id: 'calamity_stopped', name: 'The Calamity Stopped', desc: 'The thing that would have ended the world is ended instead. Children not yet born will owe you everything. (Earned before legends replaced the Calamity; kept for those lives.)',
    tier: 'legendary', trigger: { flag: 'calamity_averted' },
    rewards: [{ op: 'meter', id: 'prestige', amount: 50 }], legacy: 30,
  },
  // The four legendary accomplishments: one per legend, granted when its chain is completed. An accomplishment, never a victory.
  {
    id: 'legend_hollow_king', name: 'Slayer of the Hollow King', desc: 'You broke the phylactery of Ossian Vire. The graves of the Heartlands lie quiet.',
    tier: 'legendary', trigger: { chain: { id: 'chain_lich', step: 'done' } }, rewards: [{ op: 'meter', id: 'prestige', amount: 50 }], legacy: 30,
  },
  {
    id: 'legend_void_rift', name: 'Sealer of the Rift', desc: 'You closed the wound in Deepwood before the world forgot itself.',
    tier: 'legendary', trigger: { chain: { id: 'chain_void', step: 'done' } }, rewards: [{ op: 'meter', id: 'prestige', amount: 50 }], legacy: 30,
  },
  {
    id: 'legend_ember_tyrant', name: 'Bane of the Ember Tyrant', desc: 'You faced Vharoskar on the Ashen Slopes and the mountains cooled.',
    tier: 'legendary', trigger: { chain: { id: 'chain_dragon', step: 'done' } }, rewards: [{ op: 'meter', id: 'prestige', amount: 50 }], legacy: 30,
  },
  {
    id: 'legend_the_hush', name: 'Voice Against the Hush', desc: 'You raised the Drowned Bell and silenced the Hush. The coast speaks again.',
    tier: 'legendary', trigger: { chain: { id: 'chain_plague', step: 'done' } }, rewards: [{ op: 'meter', id: 'prestige', amount: 50 }], legacy: 30,
  },
]);
