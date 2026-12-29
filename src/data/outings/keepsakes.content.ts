/** One keepsake from each townsperson's own story (src/systems/outings/stories.ts). Small, unique to the life, and only ever given in person. */
import { content } from '../schemas';

export default content('armor', [
  { id: 'keepsake_millers_weight', name: 'Miller’s Brass Weight', slot: 'accessory', grade: 'fine', defense: 0, value: 6, mods: [{ target: 'res:stamina:max', add: 4 }],
    desc: 'The smallest weight from Odo’s grandmother’s scales, worn smooth. Carrying it, you somehow stand a little squarer.' },
  { id: 'keepsake_gathering_gloves', name: 'Wren’s Gathering Gloves', slot: 'hands', grade: 'fine', defense: 1, value: 8, mods: [{ target: 'xp:alchemy', mul: 1.05 }],
    desc: 'Soft green leather, patched at both thumbs. Wren wore them for twenty summers.' },
  { id: 'keepsake_goat_bell', name: 'Burdock’s Bell', slot: 'accessory', grade: 'fine', defense: 0, value: 4, mods: [{ target: 'res:health:max', add: 4 }],
    desc: 'A small dented bell on a plaited cord. It rings when you move quickly, which teaches you not to.' },
  { id: 'keepsake_reeves_cloak', name: 'Reeve’s Road Cloak', slot: 'cloak', grade: 'fine', defense: 1, value: 10, mods: [{ target: 'res:stamina:max', add: 5 }],
    desc: 'Undyed wool with the town’s mark stitched inside the collar, where only the wearer knows it is there.' },
  { id: 'keepsake_reading_lens', name: 'Stone-Reader’s Lens', slot: 'head', grade: 'fine', defense: 0, value: 6, mods: [{ target: 'xp:magic', mul: 1.05 }],
    desc: 'A chip of clear stone in a wire frame. Through it, old writing holds still.' },
  { id: 'keepsake_silt_gloves', name: 'Blue-Silt Gloves', slot: 'hands', grade: 'fine', defense: 0, value: 6, mods: [{ target: 'toxicity:tolerance', add: 8 }],
    desc: 'Stained to the wrist with river blue that will not wash out, and reacts to anything sour.' },
  { id: 'keepsake_fox_cord', name: 'Vixen’s Cord', slot: 'accessory', grade: 'fine', defense: 0, value: 6, mods: [{ target: 'xp:bond', mul: 1.05 }],
    desc: 'Plaited from the red hair left at the den. Animals smell it and hesitate, kindly.' },
  { id: 'keepsake_wrist_wrap', name: 'Old Guard’s Wrist Wrap', slot: 'hands', grade: 'fine', defense: 0, value: 6, mods: [{ target: 'xp:martial', mul: 1.05 }],
    desc: 'Oiled leather from a post nobody has struck in a generation. It fits.' },
  { id: 'keepsake_forge_apron', name: 'Millwright’s Apron', slot: 'cloak', grade: 'fine', defense: 0, value: 6, mods: [{ target: 'xp:smithing', mul: 1.05 }],
    desc: 'Heavy hide with a pocket for a gauge that someone filed by hand, very exactly.' },
  { id: 'keepsake_walking_cord', name: 'Walker’s Cord', slot: 'accessory', grade: 'fine', defense: 0, value: 6, mods: [{ target: 'res:stamina:max', add: 4 }],
    desc: 'A knotted cord, one knot for each road someone meant to take.' },
  { id: 'keepsake_road_boots', name: 'Carter’s Road Boots', slot: 'feet', grade: 'fine', defense: 1, value: 10, mods: [{ target: 'res:stamina:max', add: 5 }],
    desc: 'Resoled four times, each by a different town. Whoever wore them last kept count of the miles inside the left one.' },
]);
