import { content } from '../../schemas';

/** Named NPCs of the Tidelands: 10 in Saltmere, 4 in Coralreach. No romance. */
export default content('npc', [
  // ---------------------------------------------------------------- Saltmere
  {
    id: 'td_npc_harbormaster_vossa', name: 'Harbourmaster Vossa Kell', role: 'guard', race: 'human', location: 'saltmere', faction: 'tide_consortium',
    desc: 'Grey-braided and salt-cracked, Vossa has run Saltmere harbour for twenty years and knows exactly how many of her watchmen are bought.',
    values: ['honor', 'reputation', '-infamy'], personality: ['stern', 'honest', 'weary'], morality: 30, honor: 40,
    skills: { martial: 4, intrigue: 3, trade: 2 }, likes: ['pearl', 'fine_wine'], events: ['td_sm_night_unloading', 'td_sm_pirate_raid'],
  },
  {
    id: 'td_npc_prince_aurelio', name: 'Prince Aurelio Marr', role: 'noble', race: 'human', location: 'saltmere', faction: 'tide_consortium',
    desc: 'The richest merchant prince of the Consortium: soft-spoken, generous in public, and the quiet patron of the Black Tide.',
    values: ['influence', 'social_class', 'prestige', '-honor'], personality: ['scheming', 'charming', 'greedy'], morality: -35, honor: -20,
    skills: { trade: 8, intrigue: 7 }, likes: ['fine_wine', 'gemstone', 'pearl'], events: ['td_sm_merchant_prince_gala'], essential: true,
  },
  {
    id: 'td_npc_magister_lenne', name: 'Magister Lenne Quill', role: 'alchemist', race: 'elf', class: 'alchemist', location: 'saltmere',
    desc: 'Senior magister of Tidewright College, fond of explosive demonstrations and students who ask hard questions.',
    values: ['prestige', 'fame'], personality: ['curious', 'kind', 'reckless'], morality: 20, honor: 10,
    skills: { alchemy: 6, 'school:water': 2, teaching: 5 }, likes: ['reagent_pouch', 'old_tome'], events: ['td_sm_tidewright_lecture', 'td_sm_college_explosion'],
  },
  {
    id: 'td_npc_black_sal', name: 'Black Sal', role: 'thief', race: 'halfling', location: 'saltmere', faction: 'tide_consortium',
    desc: 'The Shadowhand\'s fence on the Fishgut Quay. Remembers every favour and every slight, and has never once raised her voice.',
    values: ['infamy', '-honor'], personality: ['cunning', 'patient', 'vengeful'], morality: -15, honor: 5,
    skills: { stealth: 7, intrigue: 6, trade: 5, 'style:moonless_edge': 3 }, likes: ['silver_ring', 'gemstone'], events: ['td_sm_shadowhand_offer', 'td_sm_harbour_rumor'],
  },
  {
    id: 'td_npc_captain_ysolde', name: 'Captain Ysolde Brine', role: 'sailor', race: 'tidefolk', location: 'saltmere',
    desc: 'A privateer under Consortium letters of marque who hunts corsairs, and who would very much like to hunt the Black Tide.',
    values: ['fame', 'honor'], personality: ['bold', 'loud', 'loyal'], morality: 10, honor: 25,
    skills: { martial: 5, 'style:flowing_river': 2, sailing: 8 }, likes: ['fine_wine', 'map_fragment'], events: ['td_sm_storm_season'],
  },
  {
    id: 'td_npc_father_halvard', name: 'Father Halvard', role: 'priest', race: 'human', location: 'saltmere', faction: 'order_of_dawn_faction',
    desc: 'The dock priest of Solenne. Buries the drowned, feeds the poor, and preaches against the Consortium from a fish crate.',
    values: ['morality', 'piety', '-infamy'], personality: ['devout', 'stubborn', 'kind'], morality: 50, honor: 30,
    skills: { faith: 5, 'school:healing': 3 }, likes: ['holy_symbol'], events: ['td_sm_drowned_sailor', 'td_sm_quarantine_ship'],
  },
  {
    id: 'td_npc_tobin_greaves', name: 'Tobin Greaves', role: 'merchant', race: 'halfling', location: 'saltmere',
    desc: 'Bookmaker of the Bilge Pit and owner of the Gilded Gull. Cheerful, rich, and allergic to losing.',
    values: ['fame', 'influence'], personality: ['jovial', 'greedy'], morality: -5, honor: 0,
    skills: { trade: 6, intrigue: 4 }, likes: ['fine_wine', 'gemstone'], events: ['td_sm_gambling_den', 'td_sm_spice_speculation'],
  },
  {
    id: 'td_npc_ironside_maela', name: 'Ironside Maela', role: 'smith', race: 'dwarf', class: 'blacksmith', location: 'saltmere',
    desc: 'A Hammerdeep exile who forges anchors, chain and harpoons for the fleet, and swears that sea-salt is Ferrum\'s personal enemy.',
    values: ['honor', 'prestige'], personality: ['gruff', 'proud', 'honest'], morality: 15, honor: 35,
    skills: { smith: 6, martial: 2 }, likes: ['gemstone', 'fine_wine'], events: ['td_sm_blacksmith_anchor'],
  },
  {
    id: 'td_npc_reza', name: 'Reza Hallowell', role: 'tamer', race: 'human', location: 'saltmere',
    desc: 'Owner of a travelling menagerie that never seems to travel. Loves beasts the way a jeweller loves stones.',
    values: ['fame', '-morality'], personality: ['greedy', 'charming'], morality: -20, honor: -5,
    skills: { tamer: 5, trade: 4 }, likes: ['pearl', 'silver_ring'], events: ['td_sm_tamer_menagerie'],
  },
  {
    id: 'td_npc_duelist_corvin', name: 'Corvin the Red', role: 'gladiator', race: 'orc', class: 'swordsman', location: 'saltmere',
    desc: 'Reigning favourite of the Bilge Pit. Fights in a red silk coat and bows before every lunge.',
    values: ['fame', 'honor'], personality: ['vain', 'chivalrous'], morality: 5, honor: 20,
    skills: { martial: 6, 'style:gale_step': 4 }, likes: ['fine_wine', 'silver_ring'], events: ['td_sm_pit_fight', 'td_sm_swordsman_quay_duel'],
  },
  // ---------------------------------------------------------------- Coralreach
  {
    id: 'td_npc_elder_maru', name: 'Elder Maru', role: 'noble', race: 'tidefolk', location: 'coralreach',
    desc: 'Matriarch of the Coralreach tide-folk. Speaks little, forgets nothing, and has not heard her people\'s bell in forty years.',
    values: ['morality', 'reputation', '-influence'], personality: ['wise', 'proud', 'reserved'], morality: 30, honor: 30,
    skills: { 'school:water': 4, faith: 3 }, likes: ['pearl', 'holy_symbol'], events: ['td_ch_db_hook', 'td_cr_customs_men'], essential: true,
  },
  {
    id: 'td_npc_netmender_pell', name: 'Pell the Net-Mender', role: 'sailor', race: 'human', location: 'coralreach',
    desc: 'Mends every net in Coralreach and knows every secret that gets caught in them.',
    values: ['reputation', 'morality'], personality: ['gossipy', 'warm'], morality: 20, honor: 10,
    skills: { trade: 2, crafting: 4 }, likes: ['rations', 'fine_wine'], events: ['td_cr_net_mending', 'td_cr_tavern_tales'],
  },
  {
    id: 'td_npc_keeper_odile', name: 'Keeper Odile', role: 'priest', race: 'gnome', location: 'coralreach', faction: 'order_of_dawn_faction',
    desc: 'Keeper of Coralreach light and its tiny shrine to Solenne. Reads the weather better than most wizards read the stars.',
    values: ['piety', 'morality'], personality: ['devout', 'meticulous'], morality: 35, honor: 20,
    skills: { faith: 4, 'school:light': 2, divination: 2 }, likes: ['lantern', 'holy_symbol'], events: ['td_cr_lighthouse_shrine', 'td_rg_red_sky'],
  },
  {
    id: 'td_npc_old_harrow', name: 'Old Harrow', role: 'adventurer', race: 'human', class: 'swordsman', location: 'coralreach',
    desc: 'One-legged, seventy and still dangerous. Once sailed with the man who now captains the Black Tide.',
    values: ['honor', 'fame'], personality: ['blunt', 'nostalgic'], morality: 0, honor: 15,
    skills: { martial: 7, 'style:flowing_river': 3 }, likes: ['fine_wine', 'rations'], events: ['td_cr_swordsman_old_harrow', 'td_ch_bt_hook'],
  },
]);
