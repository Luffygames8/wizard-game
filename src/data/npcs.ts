import type { NpcDef } from '../engine/types';

// Fixed, hand-written NPCs. More are generated at runtime (classmates, apprentices, locals).
export const NPCS: NpcDef[] = [
  { id: 'king_aldric', name: 'King Aldric IV', race: 'human', location: 'aurelion', role: 'monarch', morality: 30, likes: ['gems', 'artifact', 'wine'], desc: 'An aging, childless king who worries about who will inherit his throne.' },
  { id: 'archbishop', name: 'Archbishop Selene', race: 'human', location: 'aurelion', role: 'priest', morality: 50, likes: ['herbs', 'gems'], desc: 'Head of the Sun Cathedral. Kind to the faithful, merciless to the unholy.' },
  { id: 'magister_vey', name: 'Magister Vey', race: 'elf', location: 'aurelion', role: 'mentor', morality: 20, likes: ['mana_crystal', 'artifact'], trainer: 'arcane', desc: 'The Royal Academy\'s headmistress, three centuries old and impossible to impress.' },
  { id: 'old_bram', name: 'Old Bram', race: 'human', location: 'thornvale', role: 'mentor', morality: 25, likes: ['wine', 'grain'], trainer: 'fire', desc: 'A retired battlemage who runs the hedge-school.' },
  { id: 'mayor_hilde', name: 'Mayor Hilde', race: 'human', location: 'thornvale', role: 'official', morality: 15, likes: ['timber', 'grain'], desc: 'Grants licenses in Thornvale. Practical and plain-spoken.' },
  { id: 'captain_maro', name: 'Captain Maro', race: 'beastfolk', location: 'saltmere', role: 'merchant', morality: 0, likes: ['spices', 'wine'], desc: 'A fox-folk sea captain who knows every price on every coast.' },
  { id: 'guildmaster_osk', name: 'Guildmaster Osk', race: 'human', location: 'saltmere', role: 'official', morality: -5, likes: ['gems', 'silk'], desc: 'Head of the Merchant Guild, which sells Saltmere\'s licenses.' },
  { id: 'lady_ilyra', name: 'Lady Ilyra', race: 'elf', location: 'sylvaran', role: 'noble', morality: 25, likes: ['herbs', 'mana_crystal'], trainer: 'nature', desc: 'Keeper of the Leaf Throne\'s groves.' },
  { id: 'thane_borin', name: 'Thane Borin Ironvow', race: 'dwarf', location: 'khazgrund', role: 'official', morality: 15, likes: ['ore', 'wine'], trainer: 'earth', desc: 'Lord of Khazgrund. Respects deeds, not words.' },
  { id: 'chief_rukka', name: 'Chieftain Rukka', race: 'beastfolk', location: 'wildmarch', role: 'official', morality: 10, likes: ['furs', 'wine'], trainer: 'wind', desc: 'A bear-folk war-chief of the Moots.' },
  { id: 'elder_vyrax', name: 'Elder Vyrax', race: 'dragonkin', location: 'emberspire', role: 'mentor', morality: 5, likes: ['dragonscale', 'gems'], trainer: 'storm', desc: 'Keeper of the dragon rookeries. Sells eggs to the worthy.' },
  { id: 'countess_mirel', name: 'Countess Mirelle Vane', race: 'vampire', location: 'duskmoor', role: 'noble', morality: -15, likes: ['silk', 'wine', 'nightbloom'], trainer: 'blood', desc: 'Matriarch of House Vane. Elegant, ancient, dangerous.' },
  { id: 'nyx', name: 'Nyx the Fence', race: 'beastfolk', location: 'duskmoor', role: 'criminal', morality: -40, likes: ['gems', 'soul_ember'], trainer: 'shadow', desc: 'A cat-folk fence who knows every crooked deal.' },
  { id: 'lich_sovereign', name: 'The Lich Sovereign Morvain', race: 'undead', location: 'velmor', role: 'monarch', morality: -10, likes: ['soul_ember', 'artifact', 'mana_crystal'], desc: 'Ruler of the Underworld for nine hundred years. Rumored to be tired of ruling.' },
  { id: 'warden_kesh', name: 'Warden Kesh', race: 'undead', location: 'bonehollow', role: 'official', morality: 15, likes: ['grain', 'bone_dust'], trainer: 'death', desc: 'Keeper of the Black Gate. Gruff, fair, very tall.' },
  { id: 'ferrywoman_ola', name: 'Ferrywoman Ola', race: 'undead', location: 'styx', role: 'merchant', morality: 5, likes: ['spices', 'herbs'], trainer: 'water', desc: 'Knows the price of every memory on the river.' },
];

export const FIRST_NAMES: Record<string, string[]> = {
  human: ['Alden', 'Mira', 'Tobin', 'Lysa', 'Corin', 'Edda', 'Rowan', 'Nell', 'Gareth', 'Ysolde', 'Pip', 'Hale'],
  elf: ['Aerith', 'Faelar', 'Sylwen', 'Ilthar', 'Naeris', 'Thalion', 'Elowen', 'Caelir'],
  dwarf: ['Durgan', 'Helga', 'Brokk', 'Thyra', 'Gimra', 'Orrin', 'Dagna', 'Torvi'],
  beastfolk: ['Rukk', 'Tamsa', 'Vex', 'Hollo', 'Kiri', 'Brannoc', 'Suli', 'Fenn'],
  dragonkin: ['Vyrra', 'Kazrith', 'Sorrax', 'Thessa', 'Ignar', 'Zhaela', 'Drakon', 'Myrr'],
  vampire: ['Lucien', 'Seraphine', 'Viktor', 'Odile', 'Casimir', 'Morwen', 'Anselm', 'Isolde'],
  undead: ['Mortis', 'Ashlen', 'Grimm', 'Wisp', 'Calder', 'Velma', 'Hollis', 'Sorrow'],
};
export const SURNAMES = ['Ashford', 'Brightwater', 'Thorne', 'Vale', 'Stormrider', 'Greymantle', 'Duskwell', 'Oakenshield', 'Silverleaf', 'Emberfall', 'Blackbriar', 'Frost'];
