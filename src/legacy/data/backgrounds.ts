import type { BackgroundDef, TalentDef } from '../engine/types';

export const BACKGROUNDS: BackgroundDef[] = [
  { id: 'orphan', name: 'Street Orphan', econ: 'poor', realm: 'surface', gold: 3, morality: -5, prestige: -5,
    desc: 'You grew up on cobblestones, stealing bread and dodging guards.', stats: { agility: 2, luck: 1, charisma: -1 }, affinity: { shadow: 6, mind: 3 },
    traits: ['Streetwise: better at shady jobs', 'No family safety net'] },
  { id: 'farm', name: 'Farmhand Family', econ: 'poor', realm: 'surface', gold: 15, morality: 5, prestige: 0,
    desc: 'Dawn chores, harvest festivals and a big, loud family.', stats: { might: 2, willpower: 1 }, affinity: { nature: 6, earth: 4 }, traits: ['Hard worker: work pays more'] },
  { id: 'fisher', name: 'Fisherfolk', econ: 'poor', realm: 'surface', gold: 12, morality: 3, prestige: 0, regions: ['saltmere', 'thornvale', 'aurelion'],
    desc: 'Salt, nets and storms. You learned to read the sky before you could read.', stats: { agility: 1, willpower: 1 }, affinity: { water: 7, storm: 4 }, traits: ['Sea legs'] },
  { id: 'hunter', name: 'Hunter Clan', econ: 'poor', realm: 'surface', gold: 20, morality: 0, prestige: 0,
    desc: 'Raised on the hunt, among trackers and trappers.', stats: { agility: 1, might: 1 }, affinity: { wind: 5, nature: 5 }, traits: ['Tracker: more loot from beasts'], items: ['hunting_knife'] },
  { id: 'artisan', name: 'Artisan Family', econ: 'middle', realm: 'surface', gold: 80, morality: 3, prestige: 5,
    desc: 'Your parents ran a smithy and workshop. You smelled of soot and ambition.', stats: { might: 1, intellect: 1 }, affinity: { fire: 5, earth: 5 }, traits: ['Craftsman: businesses earn +10%'] },
  { id: 'merchant', name: 'Merchant House', econ: 'middle', realm: 'surface', gold: 300, morality: 0, prestige: 10,
    desc: 'Ledgers, caravans and haggling at the dinner table.', stats: { charisma: 2, intellect: 1 }, affinity: { mind: 4, arcane: 3 }, traits: ['Trader: better market prices'] },
  { id: 'temple', name: 'Temple-Raised', econ: 'middle', realm: 'surface', gold: 40, morality: 15, prestige: 5,
    desc: 'Left at the Sun Cathedral\'s steps and raised by priests.', stats: { willpower: 2, charisma: 1 }, affinity: { light: 10 }, traits: ['Blessed: Light learning +20%'] },
  { id: 'scholar', name: 'Scholar\'s Household', econ: 'middle', realm: 'surface', gold: 120, morality: 3, prestige: 8,
    desc: 'A house of books, star charts and absent-minded parents.', stats: { intellect: 3 }, affinity: { arcane: 8, mind: 3 }, traits: ['Bookworm: study gains +15%'], items: ['old_tome'] },
  { id: 'criminal', name: 'Crime Family', econ: 'middle', realm: 'surface', gold: 200, morality: -15, prestige: -5,
    desc: 'Your family runs the docks\' darker trades. Loyalty or else.', stats: { agility: 1, charisma: 1, luck: 1 }, affinity: { shadow: 7, blood: 3 }, traits: ['Underworld contacts: villain path easier'] },
  { id: 'mercenary', name: 'Mercenary Camp', econ: 'poor', realm: 'surface', gold: 30, morality: -2, prestige: 0,
    desc: 'You were raised among sellswords, learning to fight before you could spell.', stats: { might: 2, agility: 1, intellect: -1 }, affinity: { fire: 4, storm: 4 }, traits: ['Battle-hardened: +XP from fights'] },
  { id: 'hedgewitch', name: 'Hedge-Witch\'s Ward', econ: 'poor', realm: 'surface', gold: 10, morality: 2, prestige: -3,
    desc: 'Raised by an eccentric witch in a crooked cottage full of cats and potions.', stats: { intellect: 1, willpower: 1 }, affinity: { nature: 5, mind: 5, blood: 2 }, traits: ['Herbalist: potions are cheaper'], items: ['minor_heal'] },
  { id: 'noble', name: 'Noble House', econ: 'rich', realm: 'surface', gold: 1500, morality: 0, prestige: 40,
    desc: 'Silk sheets, tutors and endless expectations from a famous family name.', stats: { charisma: 2, intellect: 1, might: -1 }, affinity: { arcane: 5, light: 3 }, traits: ['Noble blood: starts as Gentry', 'Family expects greatness'], items: ['fine_robe'] },
  { id: 'royal_bastard', name: 'Royal Bastard', econ: 'middle', realm: 'surface', gold: 250, morality: 0, prestige: 10, regions: ['aurelion'],
    desc: 'Rumor says the king\'s blood runs in your veins. The court pretends you don\'t exist.', stats: { charisma: 2, willpower: 1, luck: -1 }, affinity: { light: 5, fire: 3 }, traits: ['Hidden claim: the crown is closer'] },
  // Underworld
  { id: 'risen', name: 'Crypt-Risen', econ: 'poor', realm: 'underworld', gold: 5, morality: 0, prestige: -5,
    desc: 'You woke in a crypt with no memory of your first life. The Underworld took you in.', stats: { willpower: 2 }, affinity: { death: 6, shadow: 4 }, traits: ['Blank slate: +5% all learning'] },
  { id: 'bonequarry', name: 'Bone-Quarry Laborers', econ: 'poor', realm: 'underworld', gold: 15, morality: 3, prestige: 0,
    desc: 'Your adoptive kin carve titan bones into houses. Hard, honest work.', stats: { might: 2, willpower: 1 }, affinity: { earth: 6, death: 3 }, traits: ['Hard worker: work pays more'] },
  { id: 'ferryman', name: 'Ferryman\'s Kin', econ: 'middle', realm: 'underworld', gold: 90, morality: 0, prestige: 5,
    desc: 'Your family poles the barges of the Styx, hearing every secret of the dead.', stats: { charisma: 1, intellect: 1 }, affinity: { water: 6, mind: 4 }, traits: ['Trader: better market prices'] },
  { id: 'gravenoble', name: 'House of the Grave Court', econ: 'rich', realm: 'underworld', gold: 1400, morality: -5, prestige: 40,
    desc: 'An ancient undead house that has served the Lich Sovereign for nine centuries.', stats: { charisma: 1, intellect: 2 }, affinity: { death: 5, arcane: 4 }, traits: ['Noble blood: starts as Gentry'], items: ['fine_robe'] },
];
export const BG: Record<string, BackgroundDef> = Object.fromEntries(BACKGROUNDS.map(b => [b.id, b]));

// Talent decides how many affinities you may declare as "main". Divine may take any.
export const TALENTS: TalentDef[] = [
  { id: 'common', name: 'Common', tier: 1, slots: 1, weight: 34, learn: 0.85, color: '#9a9a9a', desc: 'A modest spark. One main affinity.' },
  { id: 'gifted', name: 'Gifted', tier: 2, slots: 2, weight: 32, learn: 1.0, color: '#4caf50', desc: 'A real talent. Two main affinities.' },
  { id: 'prodigy', name: 'Prodigy', tier: 3, slots: 3, weight: 20, learn: 1.15, color: '#2f7fd8', desc: 'Teachers whisper your name. Three main affinities.' },
  { id: 'genius', name: 'Genius', tier: 4, slots: 4, weight: 11, learn: 1.3, color: '#a35ad8', desc: 'Once a generation. Four main affinities.' },
  { id: 'divine', name: 'Divine', tier: 5, slots: 99, weight: 3, learn: 1.5, color: '#f0c419', desc: 'Touched by the gods. Every affinity is yours.' },
];
export const TALENT: Record<string, TalentDef> = Object.fromEntries(TALENTS.map(t => [t.id, t]));
