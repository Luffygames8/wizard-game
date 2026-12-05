import type { BusinessDef, TitleDef } from '../engine/types';

// Licenses: cost = license * LICENSE_TIER_MULT[tier]; prestige needed = prestigeReq * PRESTIGE_TIER_MULT[tier].
// The Royal Capital (tier 5) is by far the hardest and most expensive place to open anything.
export const LICENSE_TIER_MULT = [0, 0.5, 1, 2, 4, 9];
export const PRESTIGE_TIER_MULT = [0, 0.4, 0.8, 1.3, 2.2, 4];
export const INCOME_TIER_MULT = [0, 0.6, 0.9, 1.3, 1.8, 2.6];

export const BUSINESSES: BusinessDef[] = [
  { id: 'house', name: 'House', icon: 'house', desc: 'A home of your own. Rest for free and recover faster. Owning homes adds prestige.', cost: 300, license: 0, prestigeReq: 0, income: 0, prestigePerWeek: 0.5, minTier: 1, housing: true, maxLevel: 4 },
  { id: 'farm', name: 'Farmstead', icon: 'farm', desc: 'Fields and livestock. Steady, humble income.', cost: 500, license: 60, prestigeReq: 0, income: 45, prestigePerWeek: 0.2, minTier: 1, maxTier: 3, maxLevel: 5, produces: 'grain' },
  { id: 'shop', name: 'General Store', icon: 'shop', desc: 'Sells a bit of everything to locals.', cost: 800, license: 150, prestigeReq: 15, income: 70, prestigePerWeek: 0.4, minTier: 1, maxLevel: 5, requiresKind: 'city' },
  { id: 'tavern', name: 'Tavern', icon: 'tavern', desc: 'Ale, gossip and adventurers. Good income, and NPCs come to you.', cost: 1400, license: 250, prestigeReq: 25, income: 110, prestigePerWeek: 0.6, minTier: 1, maxLevel: 5, requiresKind: 'city' },
  { id: 'apothecary', name: 'Apothecary', icon: 'potion', desc: 'Brews potions. Requires an affinity of 25+.', cost: 1800, license: 400, prestigeReq: 40, income: 150, prestigePerWeek: 0.8, minTier: 2, needsAffinity: 25, maxLevel: 5, requiresKind: 'city' },
  { id: 'smithy', name: 'Enchanted Smithy', icon: 'forge', desc: 'Forges and enchants weapons. Booms in dwarven and dragonkin cities.', cost: 2200, license: 450, prestigeReq: 50, income: 170, prestigePerWeek: 0.8, minTier: 2, needsAffinity: 25, maxLevel: 5, requiresKind: 'city' },
  { id: 'mine', name: 'Mine', icon: 'pick', desc: 'Dig ore and gems from the wild.', cost: 2500, license: 300, prestigeReq: 30, income: 160, prestigePerWeek: 0.3, minTier: 1, requiresKind: 'wild', maxLevel: 5, locations: ['frostfang', 'ruins', 'palelands', 'greywood'] },
  { id: 'trading_co', name: 'Trading Company', icon: 'ship', desc: 'Moves goods between cities. Big money, big risk.', cost: 5000, license: 1200, prestigeReq: 120, income: 400, prestigePerWeek: 1.5, minTier: 3, maxLevel: 5, requiresKind: 'city' },
  { id: 'arena', name: 'Duelling Arena', icon: 'swords', desc: 'Spectacle and wagers. Prestige pours in.', cost: 7000, license: 1800, prestigeReq: 180, income: 420, prestigePerWeek: 3, minTier: 3, maxLevel: 5, requiresKind: 'city' },
  { id: 'academy', name: 'Magic Academy', icon: 'academy', desc: 'Your own school of magic. Requires an affinity of 60+, age 25+, and a charter. Trains apprentices, earns tuition and huge prestige.', cost: 15000, license: 4000, prestigeReq: 300, income: 600, prestigePerWeek: 6, minTier: 1, needsAffinity: 60, maxLevel: 5, requiresKind: 'city' },
  { id: 'manor', name: 'Manor Estate', icon: 'manor', desc: 'A grand estate. Required for high noble titles. Counts as housing.', cost: 12000, license: 1500, prestigeReq: 250, income: 120, prestigePerWeek: 4, minTier: 2, housing: true, maxLevel: 3 },
  // illegal ventures — no license, but morality and infamy suffer
  { id: 'smuggling', name: 'Smuggling Ring', icon: 'mask', desc: 'Illegal. No license, high income, morality and infamy suffer weekly.', cost: 1500, license: 0, prestigeReq: 0, income: 260, prestigePerWeek: -0.5, minTier: 2, illegal: true, morality: -1, maxLevel: 5, requiresKind: 'city' },
  { id: 'dark_citadel', name: 'Dark Citadel', icon: 'tower', desc: 'Illegal. A fortress for a would-be dark lord. Needs morality -40 or lower. Raises minions and dread.', cost: 20000, license: 0, prestigeReq: 0, income: 350, prestigePerWeek: 0, minTier: 1, illegal: true, morality: -2, maxLevel: 3, requiresKind: 'wild' },
];
export const BUSINESS: Record<string, BusinessDef> = Object.fromEntries(BUSINESSES.map(b => [b.id, b]));

// Society ranks (0-7). Rank comes from prestige and from purchased/earned titles.
export const RANKS = ['Outcast', 'Peasant', 'Commoner', 'Citizen', 'Gentry', 'Noble', 'High Noble', 'Royalty'];
export const RANK_PRESTIGE = [-Infinity, 0, 40, 120, 300, Infinity, Infinity, Infinity]; // 5+ need titles

export const TITLES: TitleDef[] = [
  { id: 'knight', name: 'Knight of the Realm', rank: 4, realm: 'surface', prestige: 250, gold: 2500, minMorality: -20, court: 'aurelion', desc: 'Sworn to the crown. You become Gentry.' },
  { id: 'baron', name: 'Baron', rank: 5, realm: 'surface', prestige: 550, gold: 12000, needsProperty: 2, requiresTitle: 'knight', court: 'aurelion', desc: 'Lord of a barony. You become Noble.' },
  { id: 'duke', name: 'Duke', rank: 6, realm: 'surface', prestige: 1100, gold: 45000, needsProperty: 5, requiresTitle: 'baron', court: 'aurelion', desc: 'One of the great lords of the realm. High Noble.' },
  { id: 'bone_knight_t', name: 'Bone Knight', rank: 4, realm: 'underworld', prestige: 250, gold: 2200, court: 'velmor', desc: 'Oath-sworn to the Lich Sovereign. Gentry of the dead.' },
  { id: 'grave_baron', name: 'Grave Baron', rank: 5, realm: 'underworld', prestige: 550, gold: 11000, needsProperty: 2, requiresTitle: 'bone_knight_t', court: 'velmor', desc: 'Keeper of a barrow-domain. Noble.' },
  { id: 'duke_ash', name: 'Duke of Ash', rank: 6, realm: 'underworld', prestige: 1100, gold: 42000, needsProperty: 5, requiresTitle: 'grave_baron', court: 'velmor', desc: 'A pillar of the Grave Court. High Noble.' },
];
export const TITLE: Record<string, TitleDef> = Object.fromEntries(TITLES.map(t => [t.id, t]));
