import { content } from '../../schemas';

/** Named NPCs of Hammerdeep (10) and Cinderpass (4). No romance anywhere. */
export default content('npc', [
  // ------------------------------------------------------------ Hammerdeep
  {
    id: 'ip_thane_brunhild', name: 'Thane Brunhild Ashgrave', race: 'dwarf', role: 'noble', location: 'hammerdeep', faction: 'deep_holds',
    desc: 'Ruler of Hammerdeep, iron-grey braids and a voice like a dropped anvil. She keeps a ledger of every grudge the hold is owed.',
    values: ['honor', 'prestige', '-infamy'], personality: ['proud', 'honest'], morality: 15, honor: 40,
    skills: { martial: 4, intrigue: 5, command: 6 }, startRel: -5, likes: ['gemstone', 'ip_ancestor_rune'],
  },
  {
    id: 'ip_master_okkar', name: 'Grandmaster Okkar Flintbeard', race: 'dwarf', class: 'blacksmith', role: 'smith', location: 'hammerdeep', faction: 'deep_holds',
    desc: 'Head of the Anvil College. Ninety years at the forge have left him half deaf and wholly unimpressed.',
    values: ['prestige', 'honor'], personality: ['proud', 'patient'], morality: 10, honor: 30,
    skills: { smith: 6, 'school:runecraft': 2 }, likes: ['ip_fire_opal', 'iron'], events: ['ip_secret_okkar'],
  },
  {
    id: 'ip_sigrun_coalhand', name: 'Sigrun Coalhand', race: 'dwarf', class: 'blacksmith', role: 'smith', location: 'hammerdeep', faction: 'deep_holds',
    desc: 'A journeywoman with burn-scarred forearms and an itch to be named master before forty. She sees every newcomer at the anvil as competition.',
    values: ['fame', 'prestige'], personality: ['ambitious', 'proud'], morality: 0, honor: 5,
    skills: { smith: 3, martial: 2 }, likes: ['ip_wyvern_scale'],
  },
  {
    id: 'ip_lorekeeper_hadda', name: 'Lorekeeper Hadda Runeweaver', race: 'dwarf', role: 'scholar', location: 'hammerdeep', faction: 'deep_holds',
    desc: 'Keeper of the Hall of Ancestors. She knows every name carved into its walls, and which ones were chiselled out.',
    values: ['prestige', 'piety'], personality: ['curious', 'secretive'], morality: 20, honor: 15,
    skills: { 'school:runecraft': 4, 'school:earth': 2, lore: 6 }, likes: ['old_tome', 'map_fragment'], events: ['ip_secret_hadda'],
  },
  {
    id: 'ip_father_tormund', name: 'Forge-Father Tormund', race: 'dwarf', role: 'priest', location: 'hammerdeep', faction: 'deep_holds',
    desc: 'High priest of Ferrum. He blesses new blades by spitting on them, and means it kindly.',
    values: ['piety', 'honor'], personality: ['kind', 'stubborn'], morality: 30, honor: 25,
    skills: { faith: 5, smith: 2, healing: 2 }, likes: ['holy_symbol'],
  },
  {
    id: 'ip_vasska_oremonger', name: 'Vasska the Oremonger', race: 'dwarf', role: 'merchant', location: 'hammerdeep',
    desc: 'Buys every cartload out of the lower shafts and sells it upstairs at twice the price. Her scales are honest; her contracts are not.',
    values: ['influence', '-honor'], personality: ['greedy', 'scheming'], morality: -15, honor: -10,
    skills: { trade: 6, intrigue: 3 }, likes: ['gemstone', 'pearl'],
  },
  {
    id: 'ip_captain_dorrik', name: 'Captain Dorrik Stonejaw', race: 'dwarf', class: 'swordsman', role: 'guard', location: 'hammerdeep', faction: 'deep_holds',
    desc: 'Commands the Hold Guard. Fought a troll bare-handed once and has told the story every week since.',
    values: ['honor', '-infamy'], personality: ['loyal', 'brash'], morality: 10, honor: 35,
    skills: { martial: 5, 'style:iron_mountain': 3 }, likes: ['fine_wine'],
  },
  {
    id: 'ip_nim_quickfingers', name: 'Nim Quickfingers', race: 'halfling', role: 'thief', location: 'hammerdeep',
    desc: 'A halfling "courier" who knows every ventilation shaft in the hold. Dwarves hate her; their locks fear her.',
    values: ['infamy', '-honor'], personality: ['cheerful', 'scheming'], morality: -5, honor: -15,
    skills: { stealth: 6, lockpicking: 5, intrigue: 2 }, likes: ['lockpicks', 'silver_ring'], events: ['ip_secret_nim'],
  },
  {
    id: 'ip_kelda_brewmother', name: 'Kelda Brewmother', race: 'dwarf', role: 'alchemist', location: 'hammerdeep',
    desc: 'Runs the Deepcap brewery and, behind a curtain, a small apothecary. Her tonics keep the miners on their feet.',
    values: ['reputation', 'morality'], personality: ['kind', 'gossip'], morality: 15, honor: 10,
    skills: { alchemy: 3, trade: 3 }, likes: ['ip_ash_lichen', 'emberroot'],
  },
  {
    id: 'ip_ulfar_beastwarden', name: 'Ulfar Beastwarden', race: 'dwarf', role: 'tamer', location: 'hammerdeep',
    desc: 'Keeps the hold\'s tunnel hounds and pit ponies. Smells permanently of singed fur.',
    values: ['morality', 'reputation'], personality: ['gruff', 'loyal'], morality: 20, honor: 15,
    skills: { tamer: 4, martial: 2 }, likes: ['beast_feed', 'rations'],
  },
  // ------------------------------------------------------------ Cinderpass
  {
    id: 'ip_marta_caravaneer', name: 'Marta Vell', race: 'human', role: 'merchant', location: 'cinderpass', faction: 'tide_consortium',
    desc: 'Caravan mistress who runs ore down to Aldermere and salt back up. Owns twenty mules and a grudge against every toll.',
    values: ['influence', 'reputation'], personality: ['shrewd', 'honest'], morality: 5, honor: 10,
    skills: { trade: 5, martial: 1 }, likes: ['fine_wine', 'map_fragment'],
  },
  {
    id: 'ip_foreman_brask', name: 'Foreman Brask', race: 'orc', role: 'merchant', location: 'cinderpass',
    desc: 'Runs the Cinder Seam mine. Pays on time, works crews too hard, and lately has more silver than the seam explains.',
    values: ['influence', '-morality'], personality: ['greedy', 'ambitious'], morality: -20, honor: -5,
    skills: { trade: 3, martial: 3, mining: 5 },
  },
  {
    id: 'ip_old_jessa', name: 'Old Jessa', race: 'human', role: 'healer', location: 'cinderpass',
    desc: 'Runs the miners\' infirmary out of a converted stable. Has set more bones than the College has forged blades.',
    values: ['morality', '-infamy'], personality: ['kind', 'blunt'], morality: 35, honor: 15,
    skills: { healing: 5, alchemy: 2 }, likes: ['healing_draught', 'silverleaf'],
  },
  {
    id: 'ip_rook_ironside', name: 'Rook Ironside', race: 'orc', role: 'adventurer', location: 'cinderpass',
    desc: 'A one-eyed guide who walks the Ashen Slopes for hire. Sells maps, some of them real.',
    values: ['fame', 'honor'], personality: ['brash', 'loyal'], morality: 5, honor: 10,
    skills: { martial: 4, survival: 5, 'style:red_ember': 2 }, likes: ['rations', 'climbing_gear'],
  },
]);
