import { content } from '../../schemas';

/** Named NPCs of the Northmarch: 10 in Skaldhold, 4 in Frostford. No romance; lineage is teacher → student only. */
export default content('npc', [
  // ------------------------------------------------------------------ Skaldhold
  {
    id: 'nm_jarl_ragna', name: 'Jarl Ragna Ironbraid', race: 'human', class: 'swordsman', role: 'noble', location: 'skaldhold',
    desc: 'Grey-braided chief of the Ironbraid clan and first voice at the Thing. She remembers every oath sworn to her, and every one broken.',
    faction: 'clans_of_northmarch', values: ['honor', 'reputation', '-infamy'], personality: ['proud', 'just'], morality: 20, honor: 55,
    skills: { martial: 6, 'style:iron_mountain': 4, intrigue: 4 }, events: ['nm_sk_jarl_court', 'nm_ch_jarl_whispers'], essential: true,
  },
  {
    id: 'nm_sensei_hakon', name: 'Hakon Stillwater', race: 'clanborn', class: 'swordsman', role: 'knight', location: 'skaldhold',
    desc: 'Headmaster of the Skald Dojo. He fights barefoot on ice and speaks in half-sentences. Refuses oathbreakers flatly.',
    faction: 'clans_of_northmarch', values: ['honor', 'prestige'], personality: ['stern', 'patient'], morality: 25, honor: 70,
    skills: { martial: 8, 'style:flowing_river': 5, 'style:iron_mountain': 5 }, likes: ['fine_wine'], events: ['nm_sk_swordsman_dawn'],
  },
  {
    id: 'nm_skald_eydis', name: 'Eydis Silvertongue', race: 'human', role: 'bard', location: 'skaldhold',
    desc: 'The hall\'s saga-keeper. A verse from her can make a name last a hundred winters, or end it in one night.',
    faction: 'clans_of_northmarch', values: ['fame', 'honor'], personality: ['witty', 'vain'], morality: 5, honor: 15,
    skills: { lore: 5, charm: 4 }, likes: ['fine_wine', 'silver_ring'], events: ['nm_sk_saga_night'],
  },
  {
    id: 'nm_smith_torvald', name: 'Torvald Emberhand', race: 'dwarf', class: 'blacksmith', role: 'smith', location: 'skaldhold',
    desc: 'A dwarf exile who forges axes for half the clans. Competitive to a fault and generous once beaten.',
    values: ['prestige', 'fame'], personality: ['competitive', 'gruff'], morality: 10, honor: 30,
    skills: { smith: 5, martial: 2 }, likes: ['gemstone'], events: ['nm_sk_forge_contest'],
  },
  {
    id: 'nm_volva_sigrun', name: 'Sigrun the Seer', race: 'elf', class: 'wizard', role: 'priest', location: 'skaldhold',
    desc: 'Verdana\'s seeress in the grove-temple, older than the hall itself. She reads futures in antler-bone and snowfall.',
    values: ['piety', 'morality'], personality: ['cryptic', 'kind'], morality: 30, honor: 20,
    skills: { 'school:divination': 4, 'school:nature': 4, faith: 5 }, events: ['nm_sk_verdana_rite', 'nm_sk_draugr_rising'],
  },
  {
    id: 'nm_hrolf_oathless', name: 'Hrolf Oathless', race: 'clanborn', class: 'swordsman', role: 'thief', location: 'skaldhold',
    desc: 'Outlawed for breaking a blood-oath, Hrolf now sells knives, rigged holmgangs and other people\'s secrets.',
    faction: 'clans_of_northmarch', values: ['infamy', '-honor'], personality: ['scheming', 'greedy'], morality: -35, honor: -45,
    skills: { martial: 4, 'style:moonless_edge': 4, stealth: 5, intrigue: 4 }, events: ['nm_sk_fixer'],
  },
  {
    id: 'nm_astrid_redaxe', name: 'Astrid Redaxe', race: 'orc', class: 'swordsman', role: 'gladiator', location: 'skaldhold',
    desc: 'Undefeated in the mead-hall pit for six winters. Fights with an axe in each hand and a grin that scares the axes.',
    values: ['fame', 'honor'], personality: ['bold', 'cheerful'], morality: 0, honor: 35,
    skills: { martial: 6, 'style:red_ember': 5 }, likes: ['fine_wine'],
  },
  {
    id: 'nm_ulfar_saltbeard', name: 'Ulfar Saltbeard', race: 'human', role: 'merchant', location: 'skaldhold',
    desc: 'Runs the ice-market by the fjord: walrus ivory, amber, furs and anything that fell off a longship.',
    faction: 'clans_of_northmarch', values: ['-infamy', 'social_class'], personality: ['greedy', 'jovial'], morality: -5, honor: 5,
    skills: { trade: 5 }, likes: ['pearl', 'gemstone'], events: ['nm_sk_ice_market'],
  },
  {
    id: 'nm_brynja_wolfsister', name: 'Brynja Wolfsister', race: 'beastfolk', class: 'beast_tamer', role: 'tamer', location: 'skaldhold',
    desc: 'Lupine beastfolk who keeps the jarl\'s war-hounds and speaks to the Wolfpine packs as kin.',
    values: ['morality', 'piety'], personality: ['loyal', 'wild'], morality: 25, honor: 25,
    skills: { tamer: 5, 'style:hawk_eye': 3 }, events: ['nm_sk_tamer_wolfhall'],
  },
  {
    id: 'nm_gunnar_halfhand', name: 'Gunnar Half-Hand', race: 'human', class: 'alchemist', role: 'healer', location: 'skaldhold',
    desc: 'An old war-surgeon who lost three fingers to frostbite and replaced them with opinions about tinctures.',
    values: ['morality', '-infamy'], personality: ['grumpy', 'kind'], morality: 30, honor: 20,
    skills: { alchemy: 4, healing: 4 }, likes: ['fine_wine'], events: ['nm_sk_mead_of_courage'],
  },
  // ------------------------------------------------------------------ Frostford
  {
    id: 'nm_osk_ferrywarden', name: 'Osk the Ferrywarden', race: 'clanborn', role: 'guard', location: 'frostford',
    desc: 'Keeper of the ford-chains and the toll. Charges southerners double and says it is the river\'s price.',
    faction: 'clans_of_northmarch', values: ['reputation', '-infamy'], personality: ['stubborn', 'honest'], morality: 5, honor: 25,
    skills: { martial: 3, 'style:thunder_spear': 2 }, events: ['nm_ff_toll'],
  },
  {
    id: 'nm_maren_hearth', name: 'Maren Hearthkeeper', race: 'halfling', role: 'merchant', location: 'frostford',
    desc: 'Runs the Warm Hearth inn, the only neutral ground in Frostford. Hears everything; repeats it for a price.',
    values: ['social_class', 'morality'], personality: ['shrewd', 'warm'], morality: 15, honor: 10,
    skills: { trade: 4, intrigue: 3 }, likes: ['fine_wine'], events: ['nm_ff_inn_brawl'],
  },
  {
    id: 'nm_ilse_quill', name: 'Ilse Quill', race: 'human', class: 'wizard', role: 'scholar', location: 'frostford',
    desc: 'A Royal Arcanum scholar sent north to copy clan runes. Brilliant, cold-footed, and badly underpaid.',
    faction: 'crown_of_aldermere', values: ['prestige', 'fame'], personality: ['curious', 'awkward'], morality: 10, honor: 10,
    skills: { 'school:ice': 3, 'school:runecraft': 2, lore: 5 }, events: ['nm_ff_scholar_runes'],
  },
  {
    id: 'nm_kol_greymantle', name: 'Kol Greymantle', race: 'human', role: 'adventurer', location: 'frostford',
    desc: 'Trapper and tracker who knows every trail into the Wolfpine and has a scar from most of them.',
    values: ['honor', '-fame'], personality: ['quiet', 'loyal'], morality: 10, honor: 30,
    skills: { martial: 3, 'style:hawk_eye': 4, tamer: 2, survival: 5 }, events: ['nm_ff_trapper', 'nm_ch_wolf_counsel'],
  },
]);
