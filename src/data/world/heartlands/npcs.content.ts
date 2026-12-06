import { content } from '../../schemas';

/** Named NPCs of the Heartlands: 10 in Aldermere, 4 in Millbrook. No romance; relationships are friendship, rivalry and loyalty. */
export default content('npc', [
  // ------------------------------------------------------------ Aldermere
  {
    id: 'hl_chancellor_orrin', name: 'Lord Chancellor Orrin Vale', race: 'human', role: 'noble', location: 'aldermere', faction: 'crown_of_aldermere',
    desc: 'The king\'s first minister: grey, patient, courteous, and the most dangerous man at court. He keeps the realm solvent and a list of everyone who owes him.',
    values: ['influence', 'prestige', '-honor'], personality: ['scheming', 'ambitious'], morality: -35, honor: -20,
    skills: { intrigue: 9, trade: 5, 'school:mind': 2 }, likes: ['fine_wine', 'gemstone'], events: ['hl_al_chancellor_offer', 'hl_al_cloakroom'], essential: true,
  },
  {
    id: 'hl_duchess_maelis', name: 'Duchess Maelis Corve', race: 'human', role: 'noble', location: 'aldermere', faction: 'crown_of_aldermere',
    desc: 'Head of the oldest house in the Heartlands and the Chancellor\'s rival. Witty, vain, generous to friends, and absolutely ruthless to anyone who embarrasses her.',
    values: ['prestige', 'fame'], personality: ['proud', 'ambitious'], morality: -5, honor: 10,
    skills: { intrigue: 7, trade: 4, tamer: 2 }, likes: ['fine_wine', 'silver_ring', 'pearl'], events: ['hl_al_tamer_menagerie', 'hl_al_rooftop_blade'],
  },
  {
    id: 'hl_captain_brannoch', name: 'Captain Hesk Brannoch', race: 'dwarf', role: 'guard', location: 'aldermere', faction: 'crown_of_aldermere',
    desc: 'Captain of the Aldermere city watch, a square, tired dwarf who has turned down more bribes than most men have been offered. He keeps a ledger of grudges and a shorter one of debts repaid.',
    values: ['honor', 'reputation', '-infamy'], personality: ['honest', 'grim'], morality: 30, honor: 45,
    skills: { martial: 6, 'style:iron_mountain': 3, intrigue: 3 }, likes: ['rations', 'iron_sword'], events: ['hl_al_smith_guardblade'],
  },
  {
    id: 'hl_magister_quill', name: 'Magister Ottilie Quill', race: 'elf', class: 'wizard', role: 'scholar', location: 'aldermere',
    desc: 'Senior lecturer at the Royal Arcanum, two hundred years old and still delighted by a good argument. She tests students with deliberate mistakes and remembers who notices.',
    values: ['prestige', 'fame'], personality: ['curious', 'proud'], morality: 15, honor: 10,
    skills: { 'school:divination': 6, 'school:warding': 5, 'school:fire': 4 }, likes: ['old_tome', 'forbidden_codex', 'map_fragment'], events: ['hl_al_wizard_lecture', 'hl_chain_door_key'],
  },
  {
    id: 'hl_dame_sorrel', name: 'Dame Annick Sorrel', race: 'human', role: 'knight', location: 'aldermere', faction: 'order_of_dawn_faction',
    desc: 'Knight-captain of the Order of Dawn\'s Aldermere chapter. Plain-spoken, scarred, and devout, she judges people by what they would die for and is rarely wrong.',
    values: ['honor', 'piety', 'morality', '-infamy'], personality: ['pious', 'loyal'], morality: 50, honor: 60,
    skills: { martial: 7, 'style:iron_mountain': 4, 'school:light': 3, faith: 5 }, likes: ['holy_symbol', 'steel_sword'], events: ['hl_al_dawn_recruiters'],
  },
  {
    id: 'hl_fence_tallow', name: 'Jory "Tallow" Pike', race: 'halfling', role: 'thief', location: 'aldermere',
    desc: 'The best fence in the Gutterward, named for the candle stubs he trades in as a front. Cheerful, nosy, and loyal to whoever paid him last, plus a little.',
    values: ['-honor', 'infamy'], personality: ['greedy', 'cheerful'], morality: -20, honor: -15,
    skills: { stealth: 6, trade: 6, 'style:moonless_edge': 2 }, likes: ['gemstone', 'lockpicks', 'silver_ring'], events: ['hl_al_fence'],
  },
  {
    id: 'hl_arena_master_dov', name: 'Dov Harrowgate', race: 'orc', role: 'gladiator', location: 'aldermere',
    desc: 'A former Grand Colosseum champion with one good eye, now the talent scout and stablemaster of the bronze sands. He knows every fighter\'s weakness and sells that knowledge carefully.',
    values: ['fame', 'honor'], personality: ['grim', 'honest'], morality: 5, honor: 25,
    skills: { martial: 8, 'style:red_ember': 4, tamer: 2 }, likes: ['battle_axe', 'fine_wine'], events: ['hl_al_colosseum_scout'],
  },
  {
    id: 'hl_merchant_belcastre', name: 'Ines Belcastre', race: 'human', role: 'merchant', location: 'aldermere', faction: 'tide_consortium',
    desc: 'Auctioneer and Merchants\' Consortium factor in the capital. She can price anything in a glance, from a sword to a reputation.',
    values: ['prestige', 'reputation'], personality: ['ambitious', 'cautious'], morality: 0, honor: 5,
    skills: { trade: 9, intrigue: 4 }, likes: ['pearl', 'gemstone', 'fine_wine'], events: ['hl_al_auction'],
  },
  {
    id: 'hl_priest_amaury', name: 'Brother Amaury', race: 'human', role: 'priest', location: 'aldermere', faction: 'order_of_dawn_faction',
    desc: 'A stooped priest of Solenne who runs the Sunfane\'s alms-steps for the sick and poor. He believes in everyone, which is exhausting for everyone.',
    values: ['piety', 'morality'], personality: ['kind', 'pious'], morality: 70, honor: 30,
    skills: { faith: 7, 'school:healing': 4, 'school:light': 3 }, likes: ['holy_symbol', 'rations'], events: ['hl_al_noon_bells'],
  },
  {
    id: 'hl_smith_garrow', name: 'Garrow Flintmane', race: 'dwarf', role: 'smith', location: 'aldermere',
    desc: 'Master of the Royal Armory forge, gruff and exacting, who forged the king\'s own sword. He will not take an apprentice who cannot tell good iron by its ring.',
    values: ['prestige', 'honor'], personality: ['proud', 'honest'], morality: 15, honor: 30,
    skills: { smith: 8, martial: 3 }, likes: ['iron_sword', 'gemstone'], events: ['hl_al_ruined_baronet'],
  },
  // ------------------------------------------------------------ Millbrook
  {
    id: 'hl_reeve_hollis', name: 'Reeve Martha Hollis', race: 'human', role: 'noble', location: 'millbrook', faction: 'crown_of_aldermere',
    desc: 'The crown\'s reeve in Millbrook: sharp, practical, and more loyal to her town than to the tax office. She remembers who helps at harvest.',
    values: ['reputation', 'honor'], personality: ['honest', 'cautious'], morality: 25, honor: 20,
    skills: { trade: 4, intrigue: 3 }, likes: ['rations', 'letter_of_introduction'], events: ['hl_mb_smith_ploughs', 'hl_mb_knife_courier'],
  },
  {
    id: 'hl_miller_odo', name: 'Odo Brakes', race: 'human', role: 'merchant', location: 'millbrook',
    desc: 'The miller of Millbrook, a vast floury man who holds court at the Wheel & Sheaf. He knows everyone\'s debts, because most of them are to him.',
    values: ['reputation', 'fame'], personality: ['cheerful', 'greedy'], morality: 5, honor: 0,
    skills: { trade: 6 }, likes: ['fine_wine', 'rations'], events: ['hl_mb_gossip', 'hl_mb_old_soldier'],
  },
  {
    id: 'hl_herbalist_wren', name: 'Wren Ashby', race: 'halfling', class: 'alchemist', role: 'alchemist', location: 'millbrook',
    desc: 'A halfling herbalist whose millpond garden supplies half the apothecaries in Aldermere. Blunt, curious, and devoted to her bees.',
    values: ['morality', 'reputation'], personality: ['curious', 'kind'], morality: 35, honor: 10,
    skills: { alchemy: 5 }, likes: ['reagent_pouch', 'old_tome'], events: ['hl_mb_herbalist'],
  },
  {
    id: 'hl_tamer_bramble', name: 'Old Bramble Kettering', race: 'beastfolk', role: 'tamer', location: 'millbrook',
    desc: 'A grizzled ursine beastfolk who keeps hawks, hounds and an ancient boar on a farm outside town. He talks to animals more than people, and prefers their answers.',
    values: ['morality', '-infamy'], personality: ['grim', 'loyal'], morality: 30, honor: 15,
    skills: { tamer: 6, 'style:hawk_eye': 2 }, likes: ['rations', 'pearl'], events: ['hl_mb_fox_henhouse', 'hl_mb_tamer_snare'],
  },
]);
