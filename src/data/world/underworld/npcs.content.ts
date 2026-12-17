import { content } from '../../schemas';

/**
 * Named NPCs of the Hollow Deep: 10 in Duskhallow, 4 at the Bonegate. No romance anywhere.
 * `events` are their personal/secret events (used by social_secrets).
 */
export default content('npc', [
  // ------------------------------------------------------------------ Duskhallow
  {
    id: 'uw_king_malcanth', name: 'Malcanth the Ossified',
    desc: 'The King on the Bone Throne. Three hundred years dead, he no longer moves except to blink, and his court reads law from the blinks.',
    race: 'wight', class: 'wizard', role: 'noble', location: 'duskhallow', faction: 'pale_court',
    values: ['influence', 'prestige', '-fame'], personality: ['proud', 'patient'], morality: -20, honor: 10,
    skills: { 'school:necromancy': 7, 'school:time': 5, intrigue: 6 }, startRel: -5, likes: ['old_tome', 'gemstone'],
    events: ['uw_dh_bone_throne_audience'], essential: true,
  },
  {
    id: 'uw_chancellor_isolde', name: 'Chancellor Isolde Grey',
    desc: 'The voice of the silent king. She writes his decrees, signs his writs and keeps the keys to the Ossuary vaults.',
    race: 'wight', role: 'noble', location: 'duskhallow', faction: 'pale_court',
    values: ['influence', 'prestige', '-infamy'], personality: ['scheming', 'ambitious'], morality: -10, honor: -10,
    skills: { intrigue: 7, 'school:mind': 4, trade: 3 }, startRel: 0, likes: ['fine_wine', 'letter_of_introduction'],
    events: ['uw_dh_court_poison', 'uw_dh_census'],
  },
  {
    id: 'uw_magister_orvane', name: 'Magister Orvane',
    desc: 'Headmaster of the Ossuary Athenaeum, a gaunt scholar who lectures to rows of skulls and expects them to take notes.',
    race: 'wight', class: 'wizard', role: 'scholar', location: 'duskhallow', faction: 'pale_court',
    values: ['prestige', 'influence'], personality: ['curious', 'stern'], morality: 0, honor: 20,
    skills: { 'school:necromancy': 6, 'school:spirit': 5, 'school:divination': 3, lore: 6 }, startRel: 0,
    likes: ['old_tome', 'forbidden_codex'], events: ['uw_dh_wizard_ossuary_lecture'],
  },
  {
    id: 'uw_sister_ashveil', name: 'Sister Ashveil',
    desc: 'A priestess of Morrowen who washes the newly dead and sings them their own names until they remember.',
    race: 'revenant', role: 'priest', location: 'duskhallow',
    values: ['piety', 'morality', 'honor'], personality: ['kind', 'devout'], morality: 40, honor: 30,
    skills: { faith: 6, 'school:spirit': 3, 'school:healing': 2 }, startRel: 10, likes: ['holy_symbol', 'lantern'],
    events: ['uw_dh_morrowen_vigil', 'uw_dh_beggar_shade'],
  },
  {
    id: 'uw_bonewright_haggard', name: 'Old Haggard',
    desc: 'The bonewright of Bone Street. He forges with cold fire and mends the dead the way other smiths mend kettles.',
    race: 'revenant', class: 'blacksmith', role: 'smith', location: 'duskhallow',
    values: ['honor', 'prestige'], personality: ['gruff', 'honest'], morality: 15, honor: 35,
    skills: { smith: 5, martial: 3, trade: 2 }, startRel: 0, likes: ['iron', 'gemstone'],
    events: ['uw_dh_blacksmith_bone_forge', 'uw_dh_undead_mending'],
  },
  {
    id: 'uw_mother_quill', name: 'Mother Quill',
    desc: 'A soul-broker with a hundred glass jars and a smile like a ledger. Everything has a price; souls just have the highest.',
    race: 'ghoul', role: 'merchant', location: 'duskhallow', faction: 'pale_court',
    values: ['influence', '-morality'], personality: ['greedy', 'charming'], morality: -40, honor: -20,
    skills: { trade: 7, intrigue: 4, 'school:necromancy': 2 }, startRel: 0, likes: ['pearl', 'gemstone', 'silver_ring'],
    events: ['uw_dh_soul_market'],
  },
  {
    id: 'uw_captain_rusk', name: 'Captain Rusk of the Lantern Watch',
    desc: 'A revenant officer who died on a wall and simply kept standing. He keeps the canals lit and the living in line.',
    race: 'revenant', class: 'swordsman', role: 'guard', location: 'duskhallow', faction: 'pale_court',
    values: ['honor', '-infamy'], personality: ['dutiful', 'stern'], morality: 10, honor: 45,
    skills: { martial: 6, 'style:iron_mountain': 4, tactics: 4 }, startRel: -5, likes: ['fine_wine', 'steel_sword'],
    events: ['uw_dh_swordsman_revenant_duel', 'uw_dh_living_hunted'],
  },
  {
    id: 'uw_gravekeeper_mott', name: 'Gravekeeper Mott',
    desc: 'A ghoul alchemist who boils grave salts in the catacombs and tastes every batch, which is not a recommendation.',
    race: 'ghoul', class: 'alchemist', role: 'alchemist', location: 'duskhallow',
    values: ['prestige', 'fame'], personality: ['eccentric', 'generous'], morality: 5, honor: 5,
    skills: { alchemy: 5, trade: 3, herbalism: 4 }, startRel: 5, likes: ['bloodmoss', 'reagent_pouch'],
    events: ['uw_dh_alchemist_grave_salts', 'uw_dh_bone_rot'],
  },
  {
    id: 'uw_kestrel_bonecaller', name: 'Kestrel the Bonecaller',
    desc: 'She keeps the city\'s messenger ravens: birds of bone and lantern-soot that fly letters between the living and the dead.',
    race: 'wight', class: 'beast_tamer', role: 'tamer', location: 'duskhallow',
    values: ['honor', 'morality'], personality: ['quiet', 'loyal'], morality: 20, honor: 20,
    skills: { tamer: 5, 'school:spirit': 2, scouting: 4 }, startRel: 0, likes: ['beast_feed', 'rations'],
    events: ['uw_dh_tamer_bone_ravens'],
  },
  {
    id: 'uw_ferryman_oboll', name: 'Oboll the Ferryman',
    desc: 'Poles a black barge along the canals and down the River of Ash. Carries anything, asks nothing, charges double for questions.',
    race: 'ghoul', role: 'sailor', location: 'duskhallow',
    values: ['-honor', 'infamy'], personality: ['sly', 'greedy'], morality: -15, honor: -15,
    skills: { stealth: 5, trade: 4, sailing: 6 }, startRel: 0, likes: ['fine_wine', 'pearl'],
    events: ['uw_dh_counterfeit_writs', 'uw_ra_ferry_crossing'],
  },
  // ------------------------------------------------------------------ Bonegate
  {
    id: 'uw_warden_sable', name: 'Gatewarden Sable',
    desc: 'A revenant knight sworn to the Gate for two centuries. She has never let anyone through without papers, and never lost a duel over it.',
    race: 'revenant', class: 'swordsman', role: 'knight', location: 'bonegate', faction: 'pale_court',
    values: ['honor', '-infamy'], personality: ['dutiful', 'proud'], morality: 20, honor: 60,
    skills: { martial: 7, 'style:flowing_river': 5, tactics: 5 }, startRel: 0, likes: ['steel_sword', 'holy_symbol'],
    events: ['uw_bg_class_swordsman_spar', 'uw_bg_gate_toll'],
  },
  {
    id: 'uw_innkeeper_dorran', name: 'Dorran of the Last Lantern',
    desc: 'A living man who keeps the last inn before the dark. He swears he came down for a season, forty years ago.',
    race: 'human', role: 'merchant', location: 'bonegate',
    values: ['morality', 'fame'], personality: ['jovial', 'curious'], morality: 25, honor: 10,
    skills: { trade: 4, cooking: 5, rumor: 6 }, startRel: 10, likes: ['fine_wine', 'rations'],
    events: ['uw_bg_last_lantern_inn'],
  },
  {
    id: 'uw_guide_elsa', name: 'Elsa Lanternhand',
    desc: 'A living guide who leads pilgrims, mourners and fools through the Gate and, mostly, back out again.',
    race: 'halfling', role: 'adventurer', location: 'bonegate',
    values: ['honor', 'fame'], personality: ['brave', 'practical'], morality: 20, honor: 25,
    skills: { martial: 3, scouting: 6, 'school:light': 2 }, startRel: 5, likes: ['lantern', 'torch', 'rope'],
    events: ['uw_bg_crowd_of_the_newly_dead', 'uw_bg_guide_lost_pilgrims'],
  },
  {
    id: 'uw_forger_lisk', name: 'Lisk Inkfinger',
    desc: 'A twitchy forger who sells writs, veils and alibis from a crate behind the Gate. His work is good. His promises are not.',
    race: 'goblin', role: 'thief', location: 'bonegate',
    values: ['infamy', '-honor'], personality: ['cowardly', 'greedy'], morality: -20, honor: -30,
    skills: { forgery: 6, stealth: 5, trade: 3 }, startRel: 0, likes: ['gemstone', 'lockpicks'],
    events: ['uw_bg_writ_forger', 'uw_bg_undead_veil_smuggler'],
  },
]);
