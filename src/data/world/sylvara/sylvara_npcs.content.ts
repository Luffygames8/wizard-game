import { content } from '../../schemas';

/** Named NPCs of Sylvara: 10 in Lumenhal, 4 in Thornvale. `events` are their personal/secret events (social_secrets). */
export default content('npc', [
  // ------------------------------------------------------------ Lumenhal
  {
    id: 'sy_aelindra', name: 'Aelindra Vael', race: 'elf', role: 'noble', location: 'lumenhal', faction: 'sylvan_court',
    desc: 'High Speaker of the Sylvan Court. Four centuries old, patient as root and twice as stubborn. She remembers every insult to the forest.',
    values: ['honor', 'prestige', '-infamy'], personality: ['proud', 'patient'], morality: 20, honor: 40,
    skills: { 'school:light': 5, intrigue: 6, faith: 3 }, startRel: -5, likes: ['fine_wine', 'pearl'], events: ['sy_lum_speaker_confidence'], essential: true,
  },
  {
    id: 'sy_thalor', name: 'Thalor Brightbough', race: 'elf', class: 'beast_tamer', role: 'tamer', location: 'lumenhal', faction: 'sylvan_court',
    desc: 'Starkeeper of the Starlight Conservatory. Speaks to moths in a whisper and to people in a mumble. His beasts adore him.',
    values: ['morality', 'prestige'], personality: ['gentle', 'absent-minded'], morality: 35, honor: 20,
    skills: { tamer: 6, 'school:nature': 3 }, startRel: 5, likes: ['silver_ring'], events: ['sy_lum_thalor_secret'],
  },
  {
    id: 'sy_myrren', name: 'Myrren Ashleaf', race: 'elf', class: 'swordsman', role: 'guard', location: 'lumenhal', faction: 'sylvan_court',
    desc: 'Warden-captain of the boughs. Watches every outsider through slitted green eyes, and has never missed a shot.',
    values: ['honor', '-infamy'], personality: ['vigilant', 'blunt'], morality: 10, honor: 50,
    skills: { martial: 6, 'style:hawk_eye': 5 }, startRel: -10, likes: ['hunting_bow'],
  },
  {
    id: 'sy_ilvaren', name: 'Cassiel Ilvaren', race: 'elf', role: 'noble', location: 'lumenhal', faction: 'sylvan_court',
    desc: 'Head of House Ilvaren, keepers of the star-lanterns. Smiles like a blade being drawn. Wants the High Speaker\'s seat.',
    values: ['influence', 'prestige'], personality: ['ambitious', 'scheming'], morality: -25, honor: -10,
    skills: { intrigue: 7, 'school:illusion': 4 }, startRel: 0, likes: ['gemstone', 'fine_wine'], events: ['sy_lum_ilvaren_offer'],
  },
  {
    id: 'sy_quill', name: 'Quill Tumbletoe', race: 'halfling', role: 'merchant', location: 'lumenhal',
    desc: 'A halfling lantern-seller who talked his way into an elven city and never left. Knows a price for everything, including secrets.',
    values: ['-honor'], personality: ['greedy', 'cheerful'], morality: 0, honor: -10,
    skills: { trade: 6, stealth: 3 }, startRel: 10, likes: ['gemstone', 'pearl'],
  },
  {
    id: 'sy_seren', name: 'Seren of the Green Veil', race: 'elf', role: 'priest', location: 'lumenhal',
    desc: 'Priestess of Verdana who tends the city\'s oldest tree. Blesses beasts before people, and makes no apology for it.',
    values: ['piety', 'morality'], personality: ['serene', 'devout'], morality: 40, honor: 25,
    skills: { faith: 6, 'school:nature': 4, 'school:healing': 3 }, startRel: 0, likes: ['holy_symbol'],
  },
  {
    id: 'sy_orrin', name: 'Orrin Deeprow', race: 'dwarf', role: 'noble', location: 'lumenhal', faction: 'deep_holds',
    desc: 'Envoy of the Deep Holds, sent to negotiate timber rights. The elves seat him by the door. He has noticed.',
    values: ['honor', 'influence'], personality: ['stubborn', 'honest'], morality: 15, honor: 45,
    skills: { trade: 5, smith: 3, martial: 3 }, startRel: 0, likes: ['fine_wine', 'iron'],
  },
  {
    id: 'sy_lyssa', name: 'Lyssa Thornwhistle', race: 'elf', role: 'bard', location: 'lumenhal',
    desc: 'A young court poet with a sharp tongue and a sharper memory. Every scandal in Lumenhal is a verse she hasn\'t sung yet.',
    values: ['fame', 'prestige'], personality: ['witty', 'reckless'], morality: 5, honor: 0,
    skills: { 'school:sound': 3, intrigue: 4 }, startRel: 5, likes: ['fine_wine', 'old_tome'],
  },
  {
    id: 'sy_vaelith', name: 'Vaelith the Unbound', race: 'elf', class: 'wizard', role: 'scholar', location: 'lumenhal',
    desc: 'An astromancer exiled from the court for reading the stars too honestly. Lives in the Star Archive\'s highest room, and rarely sleeps.',
    values: ['prestige', '-influence'], personality: ['eccentric', 'honest'], morality: 15, honor: 10,
    skills: { 'school:divination': 5, 'school:light': 4, 'school:time': 2 }, startRel: 0, likes: ['old_tome', 'forbidden_codex'], events: ['sy_lum_vaelith_prophecy'],
  },
  {
    id: 'sy_kestrel', name: 'Kestrel', race: 'human', role: 'thief', location: 'lumenhal', faction: 'sylvan_court',
    desc: 'A human orphan raised in the root-markets beneath the city. Picks pockets for the court\'s spymasters and lies about it.',
    values: ['-honor', 'fame'], personality: ['sly', 'loyal'], morality: -5, honor: -15,
    skills: { stealth: 6, martial: 2, 'style:moonless_edge': 2 }, startRel: 0, likes: ['dagger', 'silver_ring'],
  },
  // ------------------------------------------------------------ Thornvale
  {
    id: 'sy_brannoc', name: 'Brannoc Hale', race: 'human', class: 'alchemist', role: 'alchemist', location: 'thornvale',
    desc: 'Factor of the Alchemists\' Circle in Thornvale. Buys herbs cheap, sells tinctures dear, and knows every plant on the border.',
    values: ['prestige', 'influence'], personality: ['shrewd', 'curious'], morality: 0, honor: 10,
    skills: { alchemy: 5, trade: 4 }, startRel: 5, likes: ['reagent_pouch'],
  },
  {
    id: 'sy_ysolde', name: 'Ysolde Fernwatch', race: 'elf', role: 'guard', location: 'thornvale', faction: 'sylvan_court',
    desc: 'Warden of the border hedge. Courteous to travellers, merciless to poachers, and exhausted by both.',
    values: ['honor', 'morality'], personality: ['dutiful', 'weary'], morality: 20, honor: 35,
    skills: { martial: 5, 'style:hawk_eye': 3, tamer: 2 }, startRel: 0, likes: ['rations', 'hunting_bow'],
  },
  {
    id: 'sy_marta', name: 'Old Marta', race: 'human', class: 'wizard', role: 'healer', location: 'thornvale',
    desc: 'A hedge witch who has lived on the forest border for sixty years. The elves tolerate her; the fae owe her favours.',
    values: ['morality', '-prestige'], personality: ['cranky', 'kind'], morality: 30, honor: 15,
    skills: { 'school:nature': 5, 'school:healing': 4, alchemy: 3 }, startRel: 0, likes: ['fine_wine', 'silverleaf'], events: ['sy_tho_marta_debt'],
  },
  {
    id: 'sy_dunstan', name: 'Dunstan Rook', race: 'dwarf', class: 'blacksmith', role: 'smith', location: 'thornvale',
    desc: 'The only smith within a day of the elven border, tolerated because his ploughshares are good and his forge sits outside the hedge.',
    values: ['honor'], personality: ['gruff', 'proud'], morality: 5, honor: 30,
    skills: { smith: 5, martial: 3 }, startRel: 0, likes: ['iron', 'fine_wine'],
  },
]);
