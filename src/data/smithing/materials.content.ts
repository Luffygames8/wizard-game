/**
 * Smithing materials (§8.2): seven tiers plus regional variants.
 * minRank ≈ tier, forgeLevel ≈ tier (forge levels: 1 Forge, 2 Bellows & Hearth, 3 Blast Furnace, 4 Runic Anvil,
 * 5 Beast-fire Hearth, 6 Star Crucible, 7 Void Furnace). Markets only sell tiers ≤ min(3, location tier + 1);
 * tier 4+ comes from loot, chains and events. `props` are flavor numbers (0–10) for UI and future tuning.
 * Where each material is found is noted per entry (regions/locations from docs/WORLD.md).
 */
import { content } from '../schemas';

export default content('material', [
  // ---- tier 1
  { id: 'iron', name: 'Iron', tier: 1, minRank: 1, forgeLevel: 1, value: 10,
    desc: 'Honest grey ore from the Cinderpass mines. It rusts, it bends, and it has armed every war ever fought.',
    props: { hardness: 3, edge: 3, weight: 6 }, art: { color: '#8a8f96' } },
  // ---- tier 2
  { id: 'steel', name: 'Steel', tier: 2, minRank: 2, forgeLevel: 1, value: 25,
    desc: 'Iron folded with charcoal in the Hammerdeep forges. Holds an edge through a whole campaign.',
    props: { hardness: 5, edge: 5, weight: 5 }, art: { color: '#b4bcc6' } },
  { id: 'heartwood', name: 'Deepwood Heartwood', tier: 2, minRank: 2, forgeLevel: 1, value: 22,
    desc: 'Pale core-wood from fallen Deepwood giants. Elves cut it only from trees the forest has already let go. Ideal for bows and staves.',
    props: { hardness: 3, edge: 1, weight: 2, arcane: 3, nature: 4 }, art: { color: '#c9a46a' } },
  // ---- tier 3
  { id: 'silversteel', name: 'Silversteel', tier: 3, minRank: 3, forgeLevel: 3, value: 55,
    desc: 'Steel alloyed with Frostford silver. The dead flinch from it, and it shines even under a winter sky.',
    props: { hardness: 6, edge: 6, weight: 4, holy: 3 }, art: { color: '#dfe7ef' } },
  { id: 'brinesteel', name: 'Brinesteel', tier: 3, minRank: 3, forgeLevel: 3, value: 50,
    desc: 'Tidelands steel quenched in Coralreach seawater and coral lime. It never rusts and never quite stops smelling of the sea.',
    props: { hardness: 5, edge: 6, weight: 4, water: 4 }, art: { color: '#6fb3b8' } },
  { id: 'grave_iron', name: 'Grave-iron', tier: 3, minRank: 3, forgeLevel: 3, value: 50,
    desc: 'Black ore mined beneath Bonegate, where the earth is mostly bones. Cold to the touch in any forge.',
    props: { hardness: 6, edge: 5, weight: 6, death: 4 }, art: { color: '#3b3f47' } },
  // ---- tier 4
  { id: 'mithril', name: 'Mithril', tier: 4, minRank: 4, forgeLevel: 4, value: 120,
    desc: 'Feather-light silver metal from the deepest Hammerdeep veins. The dwarves sell it once a generation and remember every buyer.',
    props: { hardness: 7, edge: 7, weight: 1, arcane: 4 }, art: { color: '#cfe8ff' } },
  // ---- tier 5
  { id: 'adamant', name: 'Adamant', tier: 5, minRank: 5, forgeLevel: 5, value: 250,
    desc: 'Dense black-green ore that only forms in the lava tubes of the Ashen Slopes. Only beast-fire is hot enough to soften it.',
    props: { hardness: 10, edge: 8, weight: 8 }, art: { color: '#264d3a' } },
  // ---- tier 6
  { id: 'starmetal', name: 'Starmetal', tier: 6, minRank: 6, forgeLevel: 6, value: 450,
    desc: 'Iron that fell burning from the sky into the snows of Wolfpine. It hums at night and points north when it hangs on a string.',
    props: { hardness: 9, edge: 9, weight: 5, arcane: 7, fate: 3 }, art: { color: '#8fa8ff', color2: '#1b1f3a' } },
  // ---- tier 7
  { id: 'dragonbone', name: 'Dragonbone', tier: 7, minRank: 6, forgeLevel: 6, value: 800,
    desc: 'Bone from a true dragon, found in the old battlefields of the Ashen Slopes. It is still warm. Some say it still remembers.',
    props: { hardness: 10, edge: 10, weight: 4, fire: 8, dragon: 8 }, art: { color: '#f2e1c2', color2: '#a8331b' } },
  { id: 'void_glass', name: 'Void-glass', tier: 7, minRank: 6, forgeLevel: 7, value: 800,
    desc: 'Black glass that washes up on the banks of the River of Ash. It cuts the light around it. Only a Void Furnace can work it without shattering the smith.',
    props: { hardness: 8, edge: 10, weight: 2, void: 9, arcane: 6 }, art: { color: '#120f1c', color2: '#7a4dff' } },
]);
