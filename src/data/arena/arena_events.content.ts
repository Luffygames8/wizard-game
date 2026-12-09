import { content } from '../schemas';

/**
 * Arena card events (§19). `special` bouts appear on a card only when an eligible special event exists; other types
 * give a themed name to a bout and add `rewards` when YOU win a fight of that type and bracket while `cond` holds
 * (the first matching event applies, so conditions here are deliberately narrow).
 */
export default content('arenaEvent', [
  // ------------------------------------------------------------------ specials (betting spectacles)
  { id: 'special_seven_gates_sprint', type: 'special', name: 'The Seven Gates Chariot Sprint', cond: { location: 'aldermere' },
    desc: 'Four chariots, seven gates and no rules about what the drivers may throw at each other. The royal box always bets.' },
  { id: 'special_knight_and_wyvern', type: 'special', bracket: 'gold', name: 'The Knight and the Wyvern', cond: { location: 'aldermere' },
    desc: 'A Gold-bracket fighter faces a chained wyvern before the court. The chain is long. Some say too long.' },
  { id: 'special_holmgang', type: 'special', name: 'Holmgang on the Ice', cond: { location: 'skaldhold', season: 'winter' },
    desc: 'Two clan champions settle a real feud on a cowhide pegged to the frozen fjord. Three shields each; then nothing.' },
  { id: 'special_naumachia', type: 'special', name: 'The Flooded Sand', cond: { location: 'saltmere' },
    desc: 'The Saltmere arena floods its pit with seawater and sends fighters out in skiffs. Half the betting is on who drowns first.' },
  { id: 'special_bone_lottery', type: 'special', name: 'The Bone Lottery', cond: { realm: 'underworld' },
    desc: 'Fighters draw bones from an urn to learn their weapons. Duskhallow wagers on the draw itself, not the fight.' },
  { id: 'special_masked_melee', type: 'special', name: 'Melee of the Unknowns',
    desc: 'Six masked fighters, no names on the card, last one standing. Rumors are the only edge, and rumors are cheap.' },
  { id: 'special_blindfold_duel', type: 'special', bracket: 'silver', name: 'The Blindfold Duel',
    desc: 'Two fighters, two blindfolds, one bell hung from each belt. The crowd must stay silent; it never does.' },
  { id: 'special_solstice_games', type: 'special', name: 'Midsummer Solstice Games', cond: { season: 'summer', region: ['heartlands', 'tidelands'] },
    desc: 'Relay races in armor, a greased-pole climb, and a tug-of-war over a pit of eels. Ridiculous, and the stakes are not.' },

  // ------------------------------------------------------------------ themed fights (rewards on your win)
  { id: 'duel_first_snow', type: 'duel', name: 'First-Snow Duel', cond: { region: 'northmarch', season: 'winter' },
    desc: 'By clan custom the first duel after the snows is fought bare-armed. Win it and the clans remember your name.',
    rewards: [{ op: 'meter', id: 'reputation', key: '$region', amount: 3 }] },
  { id: 'duel_harbor_festival', type: 'duel', name: 'Harbor Festival Duel', cond: { location: 'saltmere', season: 'summer' },
    desc: 'Merchant princes throw coin into the ring for every clean hit during the harbor festival.',
    rewards: [{ op: 'gold', amount: 20, scale: true }] },
  { id: 'duel_cheap_seats_darling', type: 'duel', bracket: 'bronze', name: 'Darling of the Cheap Seats', cond: { meter: { id: 'fame', min: 15, max: 60 } },
    desc: 'The bronze crowd has decided you are theirs. They pelt your opponent with turnips and you with flowers.',
    rewards: [{ op: 'meter', id: 'fame', amount: 2 }] },
  { id: 'death_bone_pit', type: 'death', name: 'The Bone-Pit of Duskhallow', cond: { realm: 'underworld' },
    desc: 'In the Underworld a death match is a sacrament. The dead in the stands rattle their knuckles for the victor.',
    rewards: [{ op: 'loot', table: 'loot_undead' }, { op: 'res', id: 'corruption', amount: 2 }] },
  { id: 'death_blood_harvest', type: 'death', name: 'Blood-Harvest Match', cond: { season: 'autumn' },
    desc: 'The autumn death match is older than the crown. Winners are toasted; the crowd forgets the losers by winter.',
    rewards: [{ op: 'meter', id: 'fame', amount: 5 }, { op: 'meter', id: 'infamy', amount: 2 }] },
  { id: 'champion_jubilee', type: 'champion', name: 'Jubilee Title Bout', cond: { location: 'aldermere', season: 'summer' },
    desc: 'The summer title bout is fought before the throne. Win it and the whole realm hears by autumn.',
    rewards: [{ op: 'meter', id: 'prestige', amount: 3 }, { op: 'meter', id: 'reputation', key: '$region', amount: 3 }] },
  { id: 'champion_kings_eye', type: 'champion', name: 'Under the King\'s Eye', cond: { meter: { id: 'honor', min: 40 } },
    desc: 'The monarch attends in person for a fighter of known honor. Courtiers take note of whoever wins clean.',
    rewards: [{ op: 'meter', id: 'influence', amount: 3 }] },
  { id: 'team_shieldwall', type: 'team', name: 'The Shieldwall Bout', cond: { region: 'northmarch' },
    desc: 'Pairs fight shield to shield in the old clan manner. Breaking the wall counts for more than a kill.',
    rewards: [{ op: 'meter', id: 'honor', amount: 1 }, { op: 'meter', id: 'reputation', key: '$region', amount: 1 }] },
  { id: 'pit_tamers_gala', type: 'pit', name: 'The Tamers\' Gala', cond: { class: 'beast_tamer' },
    desc: 'Once a season the pit belongs to the tamers. Win it and your beasts strut for a week.',
    rewards: [{ op: 'beastBond', amount: 3, beast: '*' }] },
  { id: 'exhibition_orphans_benefit', type: 'exhibition', name: 'Orphans\' Benefit Exhibition', cond: { meter: { id: 'morality', min: 20 } },
    desc: 'A friendly bout whose purse goes to the temple orphanage. The priests bless the winner, loudly.',
    rewards: [{ op: 'meter', id: 'morality', amount: 1 }, { op: 'meter', id: 'reputation', key: '$region', amount: 2 }] },
  { id: 'tournament_royal_lists', type: 'tournament', name: 'The Royal Lists', cond: { location: 'aldermere', season: 'summer' },
    desc: 'The once-a-year royal tournament: three rounds, banners from every province, and a knighthood for a commoner who wins.' },
]);
