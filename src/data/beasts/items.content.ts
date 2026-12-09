/**
 * Beast-care items (beasts NOTES §2): `beast_food` (consumed by feed_beasts, also bait in Beast.tame.items) and the
 * egg-incubation tools tagged heat / cold / mana / moonlight / darkness / water (not consumed by tending), plus the
 * optional injury `beast_mauled` (rolled when an epic+ beast lashes out during a failed taming).
 */
import { content } from '../schemas';

export default [
  content('item', [
    { id: 'beast_jerky', name: 'Beast Jerky', kind: 'food', value: 4, tags: ['beast_food'],
      desc: 'Strips of dried, salted meat that any carnivore will follow across a field. Feeds your beasts for a season.',
      art: { key: 'item_beast_jerky', color: '#8a4a2a' } },
    { id: 'fishmeal_cake', name: 'Fishmeal Cake', kind: 'food', value: 3, tags: ['beast_food'],
      desc: 'A pressed cake of fish, grain and oil. Otters, seals and cats will forgive you a great deal for one.',
      art: { key: 'item_fishmeal_cake', color: '#b0a070' } },
    { id: 'ember_coal', name: 'Ember Coal', kind: 'tool', value: 15, tags: ['heat'],
      desc: 'A forge coal banked in a clay pot that stays hot for a year. Keeps a nest warm anywhere.',
      art: { key: 'item_ember_coal', color: '#f06020' } },
    { id: 'frost_crystal', name: 'Frost Crystal', kind: 'tool', value: 18, tags: ['cold'],
      desc: 'A shard of northern ice that never melts. Wrapped in fur, it keeps a cold egg cold through summer.',
      art: { key: 'item_frost_crystal', color: '#a0e0ff' } },
    { id: 'mana_shard', name: 'Mana Shard', kind: 'catalyst', value: 30, rarity: 'uncommon', tags: ['mana'],
      desc: 'A sliver of crystallised magic. Laid against an egg, it feeds the hungry ones without draining you.',
      art: { key: 'item_mana_shard', color: '#6a8cff' } },
    { id: 'moonpetal_sachet', name: 'Moonpetal Sachet', kind: 'tool', value: 22, rarity: 'uncommon', tags: ['moonlight'],
      desc: 'Night-blooming petals gathered under a full moon and sewn into silk. They keep shining long after dawn; moon-touched beasts and eggs are drawn to them.',
      art: { key: 'item_moonpetal_sachet', color: '#e0e8ff' } },
    { id: 'shade_cloth', name: 'Shade Cloth', kind: 'tool', value: 12, tags: ['darkness'],
      desc: 'Heavy cloth woven with soot and night-thread. Under it, it is always midnight.',
      art: { key: 'item_shade_cloth', color: '#1a1a24' } },
    { id: 'tide_flask', name: 'Tide Flask', kind: 'tool', value: 10, tags: ['water'],
      desc: 'A stoppered flask of seawater that never seems to empty. Keeps a brine egg wet far from the coast.',
      art: { key: 'item_tide_flask', color: '#4080a0' } },
  ]),
  content('injury', [
    { id: 'beast_mauled', name: 'Mauled', permanent: false, cure: 'service:temple;gold:35',
      desc: 'A beast you tried to tame tore into you. Deep claw wounds that ache in the cold and make beasts nervous.',
      mods: [{ target: 'combat:def', add: -1 }, { target: 'res:health:max', add: -6 }, { target: 'attr:charisma', add: -1 }] },
  ]),
];
