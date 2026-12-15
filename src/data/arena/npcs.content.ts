import { content } from '../schemas';

/**
 * Camp contacts (§19 information edge). Role `camp:<fighterId>`: at Friend tier or better they reveal that
 * fighter's exact odds. Met through deck-`arena` events with `meetNpc` + `rel`.
 */
export default content('npc', [
  {
    id: 'arena_camp_tamsin', name: 'Tamsin Greyhand', race: 'human', class: 'swordsman', role: 'camp:valdris_unbroken', location: 'aldermere',
    desc: 'Valdris\'s old trainer, one-eyed and sixty, who still wraps the champion\'s hands before every bout.',
    faction: 'crown_of_aldermere', values: ['honor'], personality: ['gruff', 'loyal', 'proud'], morality: 30, honor: 40,
    skills: { martial: 6 }, likes: ['fine_wine'],
  },
  {
    id: 'arena_camp_odda', name: 'Odda Fenn', race: 'human', role: 'camp:dame_corvina_vale', location: 'aldermere',
    desc: 'Dame Corvina\'s squire: anxious, meticulous, and in debt to every tailor in the capital.',
    faction: 'crown_of_aldermere', values: ['prestige', 'honor'], personality: ['nervous', 'honest'], morality: 20, honor: 25,
    skills: { martial: 2 }, likes: ['silver_ring'],
  },
  {
    id: 'arena_camp_fenwick', name: 'Fenwick Lark', race: 'halfling', role: 'camp:the_gilded_mask', location: 'aldermere',
    desc: 'The Gilded Mask\'s dresser and the only person alive who knows the face beneath. Fenwick sells everything except that.',
    values: ['fame'], personality: ['greedy', 'charming', 'discreet'], morality: -10, honor: 0, likes: ['gemstone'],
  },
  {
    id: 'arena_camp_bodric', name: 'Bodric Ash-Beard', race: 'dwarf', role: 'camp:hrolf_redaxe', location: 'skaldhold',
    desc: 'Hrolf Red-Axe\'s shield-brother and cornerman, who sharpens the axe and tallies the blood-price owed.',
    faction: 'clans_of_northmarch', values: ['honor', 'reputation'], personality: ['loyal', 'grim'], morality: 10, honor: 30,
    skills: { martial: 4, smith: 3 }, likes: ['rations'],
  },
  {
    id: 'arena_camp_nell', name: 'Nell Pickering', race: 'halfling', class: 'alchemist', role: 'camp:mother_brine', location: 'saltmere',
    desc: 'Mother Brine\'s "niece" and bomb-mixer. Her fingers are stained six colors and she has no eyebrows.',
    faction: 'tide_consortium', values: ['fame'], personality: ['cheerful', 'reckless', 'greedy'], morality: -15, honor: -5,
    skills: { alchemy: 4 }, likes: ['reagent_pouch'],
  },
  {
    id: 'arena_camp_wick', name: 'Grave-Warden Wick', race: 'ghoul', role: 'camp:sir_ashgrave', location: 'duskhallow',
    desc: 'The ghoul who tends Sir Ashgrave\'s armor and, some say, oils the joints underneath it.',
    faction: 'pale_court', values: ['honor'], personality: ['polite', 'patient', 'macabre'], morality: 0, honor: 10,
    likes: ['grave_salts'],
  },
]);
