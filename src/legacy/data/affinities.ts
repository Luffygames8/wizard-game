import type { AffinityDef } from '../engine/types';

// Each affinity has a palette used everywhere (icons, robes, spell fx) and a list of adjacent
// affinities: a non-main affinity can be learned ("branched") only if it neighbours a main one.
export const AFFINITIES: AffinityDef[] = [
  { id: 'fire', name: 'Fire', archetype: 'Pyromancer', color: '#e8522c', color2: '#ffb347', desc: 'Raw heat and ruin. Fast, loud, devastating.',
    adjacent: ['storm', 'earth', 'light', 'blood'], spells: [
      { name: 'Ember Dart', minLevel: 0, mana: 4, power: 9, kind: 'damage' },
      { name: 'Searing Brand', minLevel: 25, mana: 9, power: 6, kind: 'dot' },
      { name: 'Inferno Pillar', minLevel: 55, mana: 18, power: 30, kind: 'damage' }] },
  { id: 'water', name: 'Water', archetype: 'Hydromancer', color: '#2f7fd8', color2: '#7fd3ff', desc: 'Flowing, patient, mending. The tide always returns.',
    adjacent: ['ice', 'nature', 'storm', 'light'], spells: [
      { name: 'Tide Lash', minLevel: 0, mana: 4, power: 8, kind: 'damage' },
      { name: 'Mending Spring', minLevel: 20, mana: 8, power: 18, kind: 'heal' },
      { name: 'Maelstrom', minLevel: 55, mana: 18, power: 27, kind: 'damage' }] },
  { id: 'ice', name: 'Ice', archetype: 'Cryomancer', color: '#7fd6e8', color2: '#e6fbff', desc: 'Stillness made weapon. Freezes foes in their tracks.',
    adjacent: ['water', 'wind', 'death'], spells: [
      { name: 'Frost Shard', minLevel: 0, mana: 4, power: 8, kind: 'damage' },
      { name: 'Glacial Bind', minLevel: 25, mana: 10, power: 6, kind: 'stun' },
      { name: 'Winter\'s Heart', minLevel: 55, mana: 18, power: 28, kind: 'damage' }] },
  { id: 'storm', name: 'Storm', archetype: 'Stormcaller', color: '#8a6cff', color2: '#ffe45c', desc: 'Lightning and thunder. Unpredictable and furious.',
    adjacent: ['fire', 'water', 'wind', 'arcane'], spells: [
      { name: 'Spark', minLevel: 0, mana: 4, power: 10, kind: 'damage' },
      { name: 'Thunderclap', minLevel: 25, mana: 10, power: 8, kind: 'stun' },
      { name: 'Chain Lightning', minLevel: 55, mana: 20, power: 33, kind: 'damage' }] },
  { id: 'earth', name: 'Earth', archetype: 'Geomancer', color: '#9a6b3c', color2: '#c9a26b', desc: 'Stone, metal and mountain. Endures everything.',
    adjacent: ['fire', 'nature', 'death'], spells: [
      { name: 'Stone Fist', minLevel: 0, mana: 4, power: 8, kind: 'damage' },
      { name: 'Granite Skin', minLevel: 20, mana: 8, power: 16, kind: 'shield' },
      { name: 'Earthquake', minLevel: 55, mana: 20, power: 30, kind: 'damage' }] },
  { id: 'wind', name: 'Wind', archetype: 'Windwalker', color: '#7cc9a0', color2: '#e1fff0', desc: 'Freedom and speed. Hard to catch, harder to hold.',
    adjacent: ['ice', 'storm', 'nature', 'mind'], spells: [
      { name: 'Gale Cut', minLevel: 0, mana: 3, power: 7, kind: 'damage' },
      { name: 'Tailwind Veil', minLevel: 20, mana: 7, power: 12, kind: 'shield' },
      { name: 'Cyclone', minLevel: 55, mana: 17, power: 26, kind: 'damage' }] },
  { id: 'nature', name: 'Nature', archetype: 'Druid', color: '#4c9a3c', color2: '#b6e36b', desc: 'Root and beast and bloom. Life in all its wildness.',
    adjacent: ['earth', 'water', 'wind', 'light', 'blood'], spells: [
      { name: 'Thorn Whip', minLevel: 0, mana: 4, power: 8, kind: 'damage' },
      { name: 'Regrowth', minLevel: 20, mana: 8, power: 20, kind: 'heal' },
      { name: 'Wrath of the Wild', minLevel: 55, mana: 18, power: 28, kind: 'damage' }] },
  { id: 'light', name: 'Light', archetype: 'Lightbringer', color: '#f0c419', color2: '#fff6c9', desc: 'Holy radiance. Heals allies, burns the unholy.',
    adjacent: ['fire', 'water', 'nature', 'arcane'], spells: [
      { name: 'Radiant Spark', minLevel: 0, mana: 4, power: 8, kind: 'damage' },
      { name: 'Blessed Light', minLevel: 15, mana: 8, power: 22, kind: 'heal' },
      { name: 'Judgement', minLevel: 55, mana: 20, power: 32, kind: 'damage' }] },
  { id: 'shadow', name: 'Shadow', archetype: 'Shadowmancer', color: '#5b3f8c', color2: '#2a1a40', desc: 'The space between lights. Secrets, stealth and fear.',
    adjacent: ['mind', 'blood', 'death', 'arcane'], spells: [
      { name: 'Shade Bolt', minLevel: 0, mana: 4, power: 9, kind: 'damage' },
      { name: 'Cloak of Night', minLevel: 20, mana: 8, power: 14, kind: 'shield' },
      { name: 'Umbral Devour', minLevel: 55, mana: 19, power: 24, kind: 'drain' }] },
  { id: 'blood', name: 'Blood', archetype: 'Hemomancer', color: '#a3122a', color2: '#ff5a6e', desc: 'Life force as currency. Powerful, costly, feared.',
    adjacent: ['shadow', 'death', 'fire', 'nature'], spells: [
      { name: 'Crimson Lance', minLevel: 0, mana: 4, power: 9, kind: 'damage' },
      { name: 'Sanguine Siphon', minLevel: 20, mana: 8, power: 12, kind: 'drain' },
      { name: 'Hemorrhage', minLevel: 50, mana: 16, power: 9, kind: 'dot' }] },
  { id: 'arcane', name: 'Arcane', archetype: 'Arcanist', color: '#3fb8c9', color2: '#d18cff', desc: 'Pure magic, the grammar beneath all spells.',
    adjacent: ['light', 'shadow', 'storm', 'mind'], spells: [
      { name: 'Arcane Missile', minLevel: 0, mana: 4, power: 9, kind: 'damage' },
      { name: 'Prismatic Ward', minLevel: 20, mana: 9, power: 18, kind: 'shield' },
      { name: 'Unmaking', minLevel: 60, mana: 22, power: 36, kind: 'damage' }] },
  { id: 'death', name: 'Death', archetype: 'Necromancer', color: '#4f8f7a', color2: '#c8ffe8', desc: 'The final door, and the hand that holds it ajar.',
    adjacent: ['shadow', 'blood', 'ice', 'earth'], spells: [
      { name: 'Grave Chill', minLevel: 0, mana: 4, power: 8, kind: 'damage' },
      { name: 'Wither', minLevel: 20, mana: 8, power: 7, kind: 'dot' },
      { name: 'Soul Harvest', minLevel: 55, mana: 20, power: 26, kind: 'drain' }] },
  { id: 'mind', name: 'Mind', archetype: 'Mentalist', color: '#e05ab4', color2: '#ffc2ea', desc: 'Illusion, charm and the will of others.',
    adjacent: ['shadow', 'arcane', 'wind'], spells: [
      { name: 'Psychic Jab', minLevel: 0, mana: 4, power: 8, kind: 'damage' },
      { name: 'Bewilder', minLevel: 20, mana: 8, power: 6, kind: 'stun' },
      { name: 'Mind Shatter', minLevel: 55, mana: 19, power: 30, kind: 'damage' }] },
];
export const AFF: Record<string, AffinityDef> = Object.fromEntries(AFFINITIES.map(a => [a.id, a]));
