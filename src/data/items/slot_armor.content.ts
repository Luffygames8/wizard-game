import { content } from '../schemas';

/**
 * Gear for the new slots (roadmap §6.15): hands, feet, cloak and accessories. Several pieces are weaker than plain
 * armour but carry effects that builds want, and several have drawbacks, so there is no single best kit.
 */
export default content('armor', [
  // head: a scholar takes the circlet over a helm
  { id: 'scribes_circlet', name: 'Scribe’s Circlet', slot: 'head', grade: 'fine', defense: 0, value: 70, set: 'scholar',
    mods: [{ target: 'xp:magic', mul: 1.15 }, { target: 'xp:research', mul: 1.1 }],
    desc: 'A thin silver band set with a reading lens. It protects nothing but your concentration.' },
  // hands
  { id: 'leather_gloves', name: 'Leather Gloves', slot: 'hands', grade: 'common', defense: 1, value: 8,
    desc: 'Plain work gloves. Better than bare hands on a rope or a hilt.' },
  { id: 'iron_gauntlets', name: 'Iron Gauntlets', slot: 'hands', grade: 'fine', defense: 3, value: 45,
    mods: [{ target: 'combat:spd', add: -1 }],
    desc: 'Articulated iron. Your fists become maces; your fingers become clumsy.' },
  { id: 'apothecary_gloves', name: 'Apothecary’s Gloves', slot: 'hands', grade: 'fine', defense: 0, value: 60,
    mods: [{ target: 'toxicity:tolerance', add: 10 }, { target: 'xp:alchemy', mul: 1.1 }],
    desc: 'Waxed kidskin to the elbow. They save your skin from what you brew, not from what you fight.' },
  // feet
  { id: 'travel_boots', name: 'Travel Boots', slot: 'feet', grade: 'common', defense: 1, value: 15,
    mods: [{ target: 'res:stamina:max', add: 5 }],
    desc: 'Broken-in boots that have walked further than most people ever will.' },
  { id: 'iron_sabatons', name: 'Iron Sabatons', slot: 'feet', grade: 'fine', defense: 3, value: 50,
    mods: [{ target: 'combat:spd', add: -1 }],
    desc: 'Plate for the feet. Heavy, loud, and very hard to sweep.' },
  { id: 'duelists_boots', name: 'Duelist’s Boots', slot: 'feet', grade: 'fine', defense: 1, value: 60, set: 'duelist',
    mods: [{ target: 'combat:spd', add: 1 }],
    desc: 'Soft soles and a reinforced heel, for footwork on wet cobbles.' },
  // cloak
  { id: 'travelling_cloak', name: 'Travelling Cloak', slot: 'cloak', grade: 'common', defense: 1, value: 12,
    mods: [{ target: 'combat:taken:ice', mul: 0.9 }],
    desc: 'Wool, oiled against the rain. A blanket at night and a hood by day.' },
  { id: 'scholars_mantle', name: 'Scholar’s Mantle', slot: 'cloak', grade: 'fine', defense: 0, value: 65, set: 'scholar',
    mods: [{ target: 'res:sanity:max', add: 10 }, { target: 'check:arcana', add: 1 }],
    desc: 'The long dark mantle of an academy fellow, with pockets for chalk and candle-ends.' },
  { id: 'warden_cloak', name: 'Warden’s Cloak', slot: 'cloak', grade: 'fine', defense: 2, value: 70, set: 'warden',
    mods: [{ target: 'res:health:max', add: 10 }],
    desc: 'Green-grey wool worn by the road wardens. It says "I am the law out here".' },
  // accessories
  { id: 'focus_ring', name: 'Ring of Focus', slot: 'accessory', grade: 'fine', defense: 0, value: 90, set: 'scholar',
    mods: [{ target: 'res:mana:max', add: 10 }],
    desc: 'A plain gold ring that hums faintly when you are about to lose your train of thought.' },
  { id: 'luck_charm', name: 'Rabbit-foot Charm', slot: 'accessory', grade: 'common', defense: 0, value: 20,
    mods: [{ target: 'attr:luck', add: 1 }],
    desc: 'It did not work for the rabbit.' },
  { id: 'bloodstone_amulet', name: 'Bloodstone Amulet', slot: 'accessory', grade: 'masterwork', defense: 0, value: 200, rarity: 'rare',
    mods: [{ target: 'combat:atk', mul: 1.08 }, { target: 'res:sanity:max', add: -10 }],
    desc: 'A dark red stone that warms when blood is spilled near it. Its wearers fight harder and sleep badly.' },
  { id: 'warden_badge', name: 'Warden’s Badge', slot: 'accessory', grade: 'common', defense: 0, value: 30, set: 'warden',
    mods: [{ target: 'check:intimidate', add: 1 }],
    desc: 'A bronze badge of the road wardens. Bandits know it; some fear it.' },
]);
