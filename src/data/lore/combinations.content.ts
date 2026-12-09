import { content } from '../schemas';

/**
 * Ancient-and-modern combinations (roadmap §6.13): each one joins a recovered ancient system to something the
 * character already knows, and has a combat mechanic that neither parent has (drain, pierce, bind, echo, surge, ward).
 */
export default content('ancientCombination', [
  { id: 'glyph_tide_bolt', name: 'Glyph-Tide Bolt', ancient: 'tidal_glyphcraft', modern: { school: { id: 'water' } }, modernText: 'Water magic',
    mechanic: 'drain', kind: 'attack', power: 14, cost: [{ op: 'res', id: 'mana', amount: -10 }],
    desc: 'A water bolt with a glyph written into it. It takes back what it spends and gives it to you.' },
  { id: 'glyph_ember_lance', name: 'Glyph-Ember Lance', ancient: 'tidal_glyphcraft', modern: { school: { id: 'fire' } }, modernText: 'Fire magic',
    mechanic: 'pierce', kind: 'attack', power: 13, cost: [{ op: 'res', id: 'mana', amount: -10 }],
    desc: 'Fire written in a line that armour cannot read. It ignores every guard.' },
  { id: 'bone_song_howl', name: 'Bone-Song Howl', ancient: 'bone_singing', modern: { beastCount: { min: 1 } }, modernText: 'A beast companion',
    mechanic: 'bind', kind: 'attack', power: 11, cost: [{ op: 'res', id: 'stamina', amount: -8 }],
    desc: 'You and your beast sing the enemy’s own bones still, and strike while it cannot move.' },
  { id: 'starlit_venom', name: 'Starlit Venom', ancient: 'starlit_alchemy', modern: { alchemyRank: { min: 1 } }, modernText: 'Alchemy training',
    mechanic: 'echo', kind: 'attack', power: 12, cost: [{ op: 'res', id: 'stamina', amount: -6 }],
    desc: 'A thrown vial brewed under distilled light. It bursts, then remembers it burst, and bursts again.' },
  { id: 'rune_struck_blow', name: 'Rune-Struck Blow', ancient: 'runeforging', modern: { smithRank: { min: 1 } }, modernText: 'Smithing training',
    mechanic: 'surge', kind: 'attack', power: 13, cost: [{ op: 'res', id: 'stamina', amount: -8 }],
    desc: 'You strike the rune on your weapon as you strike the enemy. Every blow after lands harder.' },
  { id: 'saint_river_cut', name: 'Saint’s River Cut', ancient: 'river_saint_forms', modern: { style: { id: '*' } }, modernText: 'A martial style',
    mechanic: 'ward', kind: 'attack', power: 12, cost: [{ op: 'res', id: 'stamina', amount: -8 }],
    desc: 'A cut that leaves your blade where the answer will come. Attack and guard in one motion.' },
]);
