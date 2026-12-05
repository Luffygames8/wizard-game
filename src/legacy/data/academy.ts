import type { AcademyDef, ClassDef } from '../engine/types';

export const ACADEMIES: AcademyDef[] = [
  { id: 'royal', name: 'Royal Academy of Aurelion', location: 'aurelion', realm: 'surface', tuition: 1200, prestige: 60, scholarshipTalent: 4, econ: ['rich'],
    desc: 'The most prestigious school in the world. Nobles, prodigies and politics.', classes: ['combat', 'theory', 'etiquette', 'healing', 'enchanting', 'history', 'dueling', 'statecraft', 'astral'] },
  { id: 'leafspire', name: 'Leafspire Conservatory', location: 'sylvaran', realm: 'surface', tuition: 500, prestige: 40, scholarshipTalent: 3,
    desc: 'Elven masters teach in living trees. Strong in nature, wind and light.', classes: ['combat', 'theory', 'herbalism', 'beasts', 'healing', 'history', 'astral', 'wildcraft'] },
  { id: 'anvil', name: 'Anvilhall College', location: 'khazgrund', realm: 'surface', tuition: 350, prestige: 30, scholarshipTalent: 3,
    desc: 'Dwarven runesmiths teach enchanting, earth and fire by hammer and chant.', classes: ['combat', 'theory', 'enchanting', 'runecraft', 'alchemy', 'dueling', 'commerce'] },
  { id: 'tidewater', name: 'Tidewater School', location: 'saltmere', realm: 'surface', tuition: 250, prestige: 22,
    desc: 'A practical harbor school. Merchants\' children and sailors\' kids.', classes: ['combat', 'theory', 'alchemy', 'commerce', 'navigation', 'dueling', 'beasts'] },
  { id: 'nocturne', name: 'Nocturne Institute', location: 'duskmoor', realm: 'surface', tuition: 400, prestige: 30, scholarshipTalent: 3,
    desc: 'Vampire scholars teach the dark arts, with impeccable manners.', classes: ['combat', 'theory', 'shadowcraft', 'hemomancy', 'etiquette', 'dueling', 'alchemy'] },
  { id: 'emberhall', name: 'Emberhall Rookery', location: 'emberspire', realm: 'surface', tuition: 300, prestige: 26,
    desc: 'Dragonkin masters teach among the dragon eggs.', classes: ['combat', 'theory', 'beasts', 'dueling', 'runecraft', 'stormcraft'] },
  { id: 'hedge', name: 'Village Hedge-School', location: 'thornvale', realm: 'surface', tuition: 0, prestige: 5,
    desc: 'A one-room school with a retired battlemage. Free, humble, surprisingly practical.', classes: ['combat', 'theory', 'herbalism', 'wildcraft', 'commerce'] },
  { id: 'ossuary', name: 'Ossuary College of Vael\'Mor', location: 'velmor', realm: 'underworld', tuition: 900, prestige: 55, scholarshipTalent: 4, econ: ['rich'],
    desc: 'The Underworld\'s grand college, under the Lich Sovereign\'s patronage.', classes: ['combat', 'theory', 'necromancy', 'shadowcraft', 'etiquette', 'statecraft', 'enchanting'] },
  { id: 'barrow', name: 'Barrow School of Bonehollow', location: 'bonehollow', realm: 'underworld', tuition: 0, prestige: 8,
    desc: 'A crypt-school for the common dead. Free and patient.', classes: ['combat', 'theory', 'necromancy', 'alchemy', 'commerce'] },
];
export const ACADEMY: Record<string, AcademyDef> = Object.fromEntries(ACADEMIES.map(a => [a.id, a]));

export const CLASSES: ClassDef[] = [
  { id: 'combat', name: 'Combat Casting', desc: 'Drill your main affinity for battle.', anyMain: 14, stats: { might: 1 } },
  { id: 'theory', name: 'Arcane Theory', desc: 'The grammar of magic.', aff: { arcane: 8 }, stats: { intellect: 1 }, anyMain: 6 },
  { id: 'etiquette', name: 'Court Etiquette', desc: 'Bows, titles and poisoned compliments.', stats: { charisma: 2 }, prestige: 4 },
  { id: 'healing', name: 'Restorative Arts', desc: 'Mend flesh and spirit.', aff: { light: 8, water: 6, nature: 4 }, stats: { willpower: 1 } },
  { id: 'enchanting', name: 'Enchanting', desc: 'Bind magic into objects.', aff: { arcane: 8, earth: 4 }, stats: { intellect: 1 } },
  { id: 'history', name: 'Ancient History', desc: 'Lost empires and where they hid things.', stats: { intellect: 1, luck: 1 } },
  { id: 'dueling', name: 'Dueling', desc: 'Formal spell combat. Fast reflexes.', anyMain: 8, stats: { agility: 2 } },
  { id: 'statecraft', name: 'Statecraft', desc: 'Law, taxes and power.', stats: { charisma: 1, intellect: 1 }, prestige: 6, minTerm: 3 },
  { id: 'astral', name: 'Astral Studies', desc: 'Stars, storms and the light between them.', aff: { light: 6, storm: 6, arcane: 4 } },
  { id: 'herbalism', name: 'Herbalism', desc: 'Plants that heal and plants that kill.', aff: { nature: 10, blood: 2 }, stats: { intellect: 1 } },
  { id: 'beasts', name: 'Magical Beasts', desc: 'Eggs, hatchlings and how not to get eaten.', aff: { nature: 6, wind: 4 }, stats: { willpower: 1 } },
  { id: 'wildcraft', name: 'Wildcraft', desc: 'Survive anywhere.', aff: { wind: 6, nature: 6, earth: 4 }, stats: { agility: 1 } },
  { id: 'runecraft', name: 'Runecraft', desc: 'Carve fire and stone into runes.', aff: { earth: 10, fire: 8 } },
  { id: 'alchemy', name: 'Alchemy', desc: 'Potions, poisons and explosions.', aff: { water: 6, fire: 4, blood: 4 }, stats: { intellect: 1 } },
  { id: 'commerce', name: 'Commerce', desc: 'Coins and contracts.', stats: { charisma: 1, luck: 1 }, gold: 20 },
  { id: 'navigation', name: 'Sea Magic', desc: 'Command wind and wave.', aff: { water: 10, storm: 6, wind: 4 } },
  { id: 'shadowcraft', name: 'Shadowcraft', desc: 'Stealth, fear and darkness.', aff: { shadow: 12, mind: 4 } },
  { id: 'hemomancy', name: 'Hemomancy', desc: 'The forbidden science of blood.', aff: { blood: 12, death: 4 }, stats: { willpower: 1 } },
  { id: 'necromancy', name: 'Necromancy', desc: 'Speak with, and command, the dead.', aff: { death: 12, shadow: 4 } },
  { id: 'stormcraft', name: 'Stormcraft', desc: 'Lightning drills on the volcano rim.', aff: { storm: 12, fire: 4 } },
];
export const CLASS: Record<string, ClassDef> = Object.fromEntries(CLASSES.map(c => [c.id, c]));
