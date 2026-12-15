import { content } from '../schemas';

/**
 * Folktales (roadmap §6.13): heard in towns, followed by investigation from place to place. True and exaggerated
 * tales lead to a hidden site and lost knowledge; false ones lead nowhere, which is also worth knowing.
 */
export default content('folktale', [
  { id: 'the_drowned_scholars', name: 'The Drowned Scholars', region: 'tidelands', truth: 'true', figure: 'ilvane_the_archivist',
    tale: 'Fishers in the Mire say a bell rings under the water at low tide, and that the scholars who rang it are still reading down there.',
    steps: [
      { location: 'saltmere', dc: 11, desc: 'Search the harbour records for a school that sank.', clue: 'A harbour ledger names the Tidal Lyceum and a tithe it stopped paying nine hundred years ago.' },
      { location: 'coralreach', dc: 12, using: ['charisma', 'intellect'], desc: 'Ask the oldest fishers where the bell is heard.', clue: 'They all point to the same channel in the Mire, where the water runs the wrong way.' },
      { location: 'mangrove_mire', dc: 13, using: ['intellect', 'luck'], desc: 'Follow the backward channel at low tide.', clue: 'Glyphs on a drowned arch are still casting. You copy them, and the stair beneath opens.' },
    ],
    site: 'drowned_lyceum', knowledge: 'tidal_glyphcraft' },
  { id: 'the_wyrm_under_the_pines', name: 'The Wyrm Under the Pines', region: 'northmarch', truth: 'exaggerated', figure: 'haskar_bone_singer',
    tale: 'The skalds sing of a giant who sang a dragon to sleep under the Wolfpine, and sleeps beside it still.',
    steps: [
      { location: 'skaldhold', dc: 10, using: ['charisma'], desc: 'Hear every version of the song from the skalds.', clue: 'The oldest version has no giant in it, only a small man and a long song.' },
      { location: 'wolfpine', dc: 12, using: ['agility', 'willpower'], desc: 'Find where the snow never settles.', clue: 'There is no dragon, only the bones of one, and carvings that teach the song.' },
    ],
    site: 'wyrmbone_vault', knowledge: 'bone_singing' },
  { id: 'the_falling_star_garden', name: 'The Garden Where the Star Fell', region: 'sylvara', truth: 'true', figure: 'oreth_starwright',
    tale: 'Elven children are told that a star once fell in the Deepwood, and that a garden grew where it landed that nothing can kill.',
    steps: [
      { location: 'lumenhal', dc: 12, desc: 'Read the court annals for a fallen star.', clue: 'The annals name Oreth Starwright and a grove she was banished to.' },
      { location: 'thornvale', dc: 11, using: ['charisma'], desc: 'Ask the foresters about a grove that never withers.', clue: 'They avoid one hollow in winter, when it glows.' },
      { location: 'deepwood', dc: 14, using: ['willpower', 'intellect'], desc: 'Walk into the glowing hollow.', clue: 'Oreth’s notes are cut into the trees. The hollow opens beneath them.' },
    ],
    site: 'starfall_hollow', knowledge: 'starlit_alchemy' },
  { id: 'the_first_anvil', name: 'The First Anvil', region: 'ironpeaks', truth: 'true', figure: 'durgrim_first_smith',
    tale: 'Dwarven smiths swear that the first forge never went out, only went under, and that its anvil still rings when the mountain shakes.',
    steps: [
      { location: 'hammerdeep', dc: 12, desc: 'Study the guild’s founding records.', clue: 'The records place the First Forge under the Ashen Slopes, before the lava came.' },
      { location: 'anvilspire', dc: 13, using: ['intellect', 'might'], desc: 'Learn the oldest runes from the masters of Anvilspire.', clue: 'Three runes no one can read any more. You can read one.' },
      { location: 'ashen_slopes', dc: 14, using: ['willpower', 'might'], desc: 'Listen for the anvil after a tremor.', clue: 'It rings. Behind a cooled lava wall, a stair leads down to the First Forge.' },
    ],
    site: 'first_forge_deep', knowledge: 'runeforging' },
  { id: 'the_saint_of_the_road', name: 'The Saint of the Road', region: 'heartlands', truth: 'exaggerated', figure: 'saint_maren',
    tale: 'Every innkeeper on the Heartlands road has a story about Saint Maren, who beat a hundred bandits with one sword and never shed a drop of her own blood.',
    steps: [
      { location: 'millbrook', dc: 10, using: ['charisma'], desc: 'Collect the innkeepers’ stories.', clue: 'The stories disagree about everything except a burrow in the Greywood where she trained.' },
      { location: 'aldermere', dc: 12, desc: 'Check the stories against the court records.', clue: 'Nine fights, not a hundred. But the records describe her forms in detail.' },
      { location: 'greywood', dc: 12, using: ['agility', 'intellect'], desc: 'Find the burrow where she trained.', clue: 'Her forms are scratched into the walls of a warren that something else now lives in.' },
    ],
    site: 'greywood_warren', knowledge: 'river_saint_forms' },
  { id: 'the_golden_king', name: 'The Tomb of the Golden King', region: 'heartlands', truth: 'false', figure: 'aldric_the_golden',
    tale: 'Somewhere under Aldermere lies Aldric the Golden in a tomb of solid gold, waiting for someone clever enough to find the door.',
    steps: [
      { location: 'aldermere', dc: 11, desc: 'Search the city archives for the tomb.', clue: 'The archives mention Aldric often, always about salt taxes.' },
      { location: 'aetherfall', dc: 12, desc: 'Consult the great library.', clue: 'A historian’s note: the tomb story was invented by a tavern keeper to sell maps.' },
    ],
    falseText: 'There is no golden tomb, and never was. You have learned how a legend is made, which is its own kind of treasure.' },
  { id: 'the_moonwell_maidens', name: 'The Moonwell Maidens', region: 'sylvara', truth: 'false',
    tale: 'They say three maidens wait at a well in the forest and grant one wish to anyone who brings them silver.',
    steps: [
      { location: 'thornvale', dc: 10, using: ['charisma'], desc: 'Ask who has ever met the maidens.', clue: 'Everyone knows someone who did. No one did themselves. The silver all went to one family of guides.' },
    ],
    falseText: 'The maidens are a guide family’s invention. You keep your silver.' },
]);
