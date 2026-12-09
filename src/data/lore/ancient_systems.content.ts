import { content } from '../schemas';

/** Lost ancient systems (roadmap §6.13): each has its own philosophy and needs a modern foundation to make sense. */
export default content('ancientSystem', [
  { id: 'tidal_glyphcraft', name: 'Tidal Glyphcraft', domain: 'magic', requires: { anySchool: {} }, requiresText: 'Any school of magic',
    philosophy: 'A spell is a sentence, and the sea never stops reading.', desc: 'The Lyceum’s art of writing spells into moving things, so they keep working.' },
  { id: 'bone_singing', name: 'Bone-Singing', domain: 'bonding', requires: { beastCount: { min: 1 } }, requiresText: 'A beast companion',
    philosophy: 'Every creature is held together by a song. Learn it, and you can hold it too.', desc: 'Haskar’s way of reaching a beast through the music of its bones.' },
  { id: 'starlit_alchemy', name: 'Starlit Alchemy', domain: 'alchemy', requires: { alchemyRank: { min: 1 } }, requiresText: 'Alchemy training',
    philosophy: 'Light remembers. A draught made under it remembers too.', desc: 'Oreth’s art of brewing with distilled starlight, so a remedy works more than once.' },
  { id: 'runeforging', name: 'Runeforging', domain: 'smithing', requires: { smithRank: { min: 1 } }, requiresText: 'Smithing training',
    philosophy: 'Steel is a promise. The rune is what it promises.', desc: 'Durgrim’s art of writing runes into cooling steel.' },
  { id: 'river_saint_forms', name: 'The River Saint’s Forms', domain: 'martial', requires: { style: { id: '*' } }, requiresText: 'A martial style',
    philosophy: 'Never meet a blow. Become the place it cannot go.', desc: 'Saint Maren’s forms, in which every cut leaves a guard behind it.' },
]);
