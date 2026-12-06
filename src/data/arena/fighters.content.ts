import { content } from '../schemas';

/**
 * Named arena fighters (§19). Brackets follow the arena NOTES stat scale:
 * Bronze ~40/8/6/6 · Silver ~60/12/9/9 · Gold ~85/18/13/13 · Champion ~120/25/18/17.
 * `honor` makes bribes harder (DC 10 + honor/10); honor below −30 marks the fighter evil in combat.
 * The highest-rated Champion (Valdris the Unbroken) is the reigning titleholder you must unseat.
 * Camp contacts (role `camp:<fighterId>`) live in npcs.content.ts.
 */
export default content('arenaFighter', [
  // ------------------------------------------------------------------ bronze
  {
    id: 'brannoc_oxshoulder', name: 'Brannoc Ox-Shoulder', race: 'orc', class: 'swordsman', bracket: 'bronze', style: 'open_palm',
    desc: 'A former quarry hauler who fights bare-handed and laughs when he is hit. He has never once yielded first.',
    stats: { hp: 50, atk: 9, def: 5, spd: 4 }, traits: ['brawler', 'crowd_favorite', 'slow'], honor: 15,
  },
  {
    id: 'pip_quickfingers', name: 'Pip Quickfingers', race: 'halfling', class: 'swordsman', bracket: 'bronze', style: 'moonless_edge',
    desc: 'Two knives, no shame. Pip cut purses in the stands before he cut opponents on the sand, and still does both.',
    stats: { hp: 32, atk: 8, def: 5, spd: 10 }, traits: ['dirty_fighter', 'fast', 'bribable'], honor: -15,
  },
  {
    id: 'sister_maelis', name: 'Sister Maelis', race: 'human', class: 'wizard', bracket: 'bronze',
    desc: 'A lay sister of the Dawn who fights to pay for an orphan house. She heals her own wounds mid-bout and refuses every bribe.',
    stats: { hp: 38, atk: 7, def: 7, spd: 6 }, traits: ['healer', 'light', 'incorruptible'], honor: 45,
  },
  {
    id: 'garr_and_cinder', name: 'Garr and Cinder', race: 'beastfolk', class: 'beast_tamer', bracket: 'bronze',
    desc: 'A lupine tamer and his ash hound, billed as one fighter. The hound bites first; Garr apologizes afterwards.',
    stats: { hp: 42, atk: 8, def: 6, spd: 8 }, traits: ['beast_partner', 'pack_tactics'], honor: 5,
  },
  {
    id: 'old_tobin', name: 'Old Tobin', race: 'dwarf', class: 'blacksmith', bracket: 'bronze',
    desc: 'A grey smith who fights in his own forge-apron with a hammer he made at twelve. Slow, stubborn and nearly impossible to knock down.',
    stats: { hp: 48, atk: 7, def: 9, spd: 3 }, traits: ['armored', 'stubborn', 'slow'], honor: 25,
  },
  {
    id: 'lys_of_the_reeds', name: 'Lys of the Reeds', race: 'elf', class: 'swordsman', bracket: 'bronze', style: 'hawk_eye',
    desc: 'An elven archer exiled from Sylvara for a reason she will not name. She keeps her distance on the sand and in conversation.',
    stats: { hp: 34, atk: 9, def: 4, spd: 8 }, traits: ['ranged', 'fragile', 'aloof'], honor: 15,
  },
  // ------------------------------------------------------------------ silver
  {
    id: 'hrolf_redaxe', name: 'Hrolf Red-Axe', race: 'human', class: 'swordsman', bracket: 'silver', style: 'red_ember',
    desc: 'A Northmarch clansman who came south to pay a blood-price in arena purses. He fights every bout as if it were the feud.',
    stats: { hp: 66, atk: 13, def: 8, spd: 8 }, traits: ['berserker', 'northmarch', 'grudge_holder'], honor: 20,
  },
  {
    id: 'the_gilded_mask', name: 'The Gilded Mask', race: 'human', class: 'swordsman', bracket: 'silver', style: 'gale_step',
    desc: 'Nobody knows the face behind the golden mask. Half the city thinks a disgraced noble; the other half has money riding on it.',
    stats: { hp: 56, atk: 12, def: 8, spd: 12 }, traits: ['showman', 'mysterious', 'fast'], honor: -5,
  },
  {
    id: 'vessa_thornwhip', name: 'Vessa Thornwhip', race: 'elf', class: 'wizard', bracket: 'silver',
    desc: 'A Sylvan nature-mage who grows briar lashes from the sand itself. The groundskeepers hate her.',
    stats: { hp: 54, atk: 12, def: 8, spd: 10 }, traits: ['nature', 'control', 'ranged'], honor: 20,
  },
  {
    id: 'korga_ironjaw', name: 'Korga Ironjaw', race: 'orc', class: 'swordsman', bracket: 'silver', style: 'iron_mountain',
    desc: 'A greatsword the size of a door and a jaw rebuilt in iron after a bout she still won. Korga fights for whoever pays and says so.',
    stats: { hp: 72, atk: 13, def: 9, spd: 6 }, traits: ['heavy', 'mercenary', 'bribable'], honor: 0,
  },
  {
    id: 'marrow', name: 'Marrow', race: 'ghoul', class: 'swordsman', bracket: 'silver',
    desc: 'A ghoul from the Duskhallow bone-pits who eats what he defeats, or so the posters say. He has never denied it.',
    stats: { hp: 62, atk: 12, def: 9, spd: 9 }, traits: ['undead', 'terrifying', 'death_match_veteran'], honor: -35,
  },
  {
    id: 'ula_saltborn', name: 'Ula Saltborn', race: 'tidefolk', class: 'swordsman', bracket: 'silver', style: 'thunder_spear',
    desc: 'A tidefolk harpooner who learned the spear on whale-boats. Saltmere sailors bet on her out of loyalty and usually win.',
    stats: { hp: 58, atk: 12, def: 9, spd: 10 }, traits: ['reach', 'tidelands', 'crowd_favorite'], honor: 15,
  },
  // ------------------------------------------------------------------ gold
  {
    id: 'dame_corvina_vale', name: 'Dame Corvina Vale', race: 'human', class: 'swordsman', bracket: 'gold', style: 'flowing_river',
    desc: 'A knight of Aldermere who fights in the arena to keep her fief out of a cousin\'s hands. Her bouts are clean, slow and merciless.',
    stats: { hp: 86, atk: 17, def: 15, spd: 12 }, traits: ['knight', 'defensive', 'incorruptible'], honor: 65,
  },
  {
    id: 'azhar_of_cinders', name: 'Azhar of the Cinders', race: 'dragonkin', class: 'wizard', bracket: 'gold',
    desc: 'A dragonkin fire-caster from Cinderpass who scorches the sand to glass. The house charges extra for front-row seats and burn salve.',
    stats: { hp: 78, atk: 20, def: 11, spd: 13 }, traits: ['fire', 'glass_cannon', 'showman'], honor: 10,
  },
  {
    id: 'sir_ashgrave', name: 'Sir Ashgrave', race: 'wight', class: 'swordsman', bracket: 'gold', style: 'iron_mountain',
    desc: 'A knight who died at the Bonegate four centuries ago and never put down his sword. The Pale Court sponsors him; nobody asks why.',
    stats: { hp: 94, atk: 18, def: 14, spd: 9 }, traits: ['undead', 'armored', 'pale_court'], honor: -20,
  },
  {
    id: 'mother_brine', name: 'Mother Brine', race: 'halfling', class: 'alchemist', bracket: 'gold',
    desc: 'A grandmotherly Saltmere alchemist with a bandolier of bombs and a smile that has never once reached her eyes.',
    stats: { hp: 74, atk: 17, def: 11, spd: 15 }, traits: ['bombs', 'poisoner', 'bribable'], honor: -15,
  },
  {
    id: 'kesh_stormcaller', name: 'Kesh Stormcaller', race: 'beastfolk', class: 'wizard', bracket: 'gold',
    desc: 'A feline storm-mage who moves like a dropped lantern and hits like the lightning she calls. Gamblers call her "the Coin Toss".',
    stats: { hp: 80, atk: 18, def: 12, spd: 16 }, traits: ['lightning', 'fast', 'erratic'], honor: 5,
  },
  // ------------------------------------------------------------------ champion
  {
    id: 'valdris_unbroken', name: 'Valdris the Unbroken', race: 'human', class: 'swordsman', bracket: 'champion', style: 'flowing_river',
    desc: 'Reigning Champion of the Grand Colosseum: thirty-one defenses, no losses, and a scar for each. He spares every yielded foe and the crowd adores him for it.',
    stats: { hp: 130, atk: 26, def: 19, spd: 17 }, traits: ['titleholder', 'merciful', 'incorruptible', 'crowd_favorite'], honor: 70,
  },
  {
    id: 'ysolde_the_red_queen', name: 'Ysolde, the Red Queen', race: 'dwarf', class: 'blacksmith', bracket: 'champion',
    desc: 'Hammerdeep\'s champion, who forged her own war-hammer and her own legend. She has wanted Valdris\'s title for nine years.',
    stats: { hp: 126, atk: 25, def: 18, spd: 15 }, traits: ['armored', 'challenger', 'ironpeaks'], honor: 35,
  },
  {
    id: 'the_pale_duelist', name: 'The Pale Duelist', race: 'revenant', class: 'swordsman', bracket: 'champion', style: 'moonless_edge',
    desc: 'A revenant who walked up out of the Underworld to fight on the surface. It never speaks, never yields, and has never been seen to breathe.',
    stats: { hp: 115, atk: 26, def: 17, spd: 19 }, traits: ['undead', 'relentless', 'never_yields'], honor: -40,
  },
]);
