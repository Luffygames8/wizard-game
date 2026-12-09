import { content } from '../schemas';

/**
 * The 12 standing meters (§11). Each has ≥2 sources, ≥2 uses and one tension, by design rule.
 * Behavior (range, decay, thresholds, ladders) comes from the generic Meter framework in core/meters.ts.
 */
export default content('meter', [
  {
    id: 'fame', name: 'Fame', desc: 'How widely you are known, for good or ill.', scope: 'global', min: 0, max: 100000, start: 0,
    decay: { perSeason: 2, toward: 0 },
    thresholds: [
      { at: 50, label: 'Adventurer', desc: 'Guild clerks know your name; better contracts appear.' },
      { at: 200, label: 'Seasoned', desc: 'Crowds favor you, recruits seek you out (title also needs 3 Great feats).' },
      { at: 500, label: 'Hero or Infamous', desc: 'Nobles seek audiences; assassins and bounty hunters seek you too.' },
      { at: 1200, label: 'Legend', desc: 'Songs are sung of you (title also needs 3 Legendary feats).' },
    ],
    sources: ['Feats (Minor 5 · Notable 15 · Great 40 · Legendary 100)', 'Arena wins and public deeds', 'Famous apprentices and weapons you forged'],
    uses: ['Titles (with minimum feats)', 'Contract access, crowd favor and recruits', 'Arena bracket advancement'],
    tension: 'High Fame makes you findable: assassins, rivals, bounty hunters and beggars come to you.',
  },
  {
    id: 'honor', name: 'Honor', desc: 'Whether you keep your word and fight fair.', scope: 'global', min: -100, max: 100, start: 0,
    thresholds: [
      { at: -50, label: 'Oathbreaker', desc: 'No one trusts your word.' },
      { at: 40, label: 'Honorable', desc: 'Honor-bound martial styles open to you.' },
      { at: 80, label: 'Paragon', desc: 'Duels can be settled by your word alone.' },
    ],
    sources: ['Keeping or breaking oaths', 'Fair duels, finishing contracts, sparing foes', 'Abandoning contracts and throwing fights'],
    uses: ['Martial masters and knightly orders accept you', 'Duel challenges are accepted', 'Nobles trust your deals'],
    tension: 'Dishonorable choices are often faster or richer.',
  },
  {
    id: 'prestige', name: 'Prestige', desc: 'Respect from elite institutions: academies, courts, guilds and masters.', scope: 'global', min: 0, max: 100000, start: 0,
    decay: { perSeason: 0.5, toward: 0 },
    thresholds: [{ at: 100, label: 'Respected', desc: 'Academies and guilds treat you as a peer.' }, { at: 300, label: 'Eminent', desc: 'Courts invite your counsel.' }],
    sources: ['Mastery ranks and degrees', 'Masterpieces and titles', 'Owning an academy'],
    uses: ['Academy entry and mentor access', 'Court invitations', 'Licensing'],
    tension: 'Costs time and money to maintain (galas, patronage); scandals drop it sharply.',
  },
  {
    id: 'infamy', name: 'Infamy', desc: 'Fear and criminal notoriety.', scope: 'global', min: 0, max: 100, start: 0,
    decay: { perSeason: 1, toward: 0 },
    thresholds: [
      { at: 20, label: 'Suspect', desc: 'Guards watch you; the underworld will talk to you.' },
      { at: 50, label: 'Wanted', desc: 'Bounty hunters come; the Holy Order is hostile.' },
      { at: 80, label: 'Dread Name', desc: 'The villain path opens; honorable paths close.' },
    ],
    sources: ['Crimes and cruelty', 'Villain contracts', 'The Dark Lord path'],
    uses: ['Intimidation', 'Underworld access and Thieves’ guild ranks', 'Villain win path'],
    tension: 'Guards, bounty hunters and Holy Order hostility; locks honorable paths.',
  },
  {
    id: 'morality', name: 'Morality', desc: 'Your actual good or evil. Partly hidden: others only judge the deeds they witness.', scope: 'global', min: -100, max: 100, start: 0,
    thresholds: [
      { at: -60, label: 'Cruel', desc: 'Dark magic and dark patrons come easily.' },
      { at: 60, label: 'Kind', desc: 'Light magic and good deities favor you.' },
    ],
    sources: ['Public deeds', 'Hidden deeds (count toward reputation only if witnessed)', 'How you treat apprentices, beasts and NPCs'],
    uses: ['Faction attitudes', 'Beast evolution branches', 'Ancient weapon loyalty'],
    tension: 'A mismatch between your Morality and your public reputation can be exposed.',
  },
  {
    id: 'piety', name: 'Piety', desc: 'Favor with a particular god and church.', scope: 'keyed', keyKind: 'deity', min: 0, max: 100, start: 0,
    decay: { perSeason: 1, toward: 0 },
    thresholds: [{ at: 25, label: 'Faithful', desc: 'First blessing.' }, { at: 60, label: 'Devout', desc: 'Greater blessing.' }, { at: 90, label: 'Chosen', desc: 'Miracles.' }],
    sources: ['Worship and offerings', 'Temple service', 'Holy contracts'],
    uses: ['Blessings', 'Healing and sanctuary', 'Faith power for Clerics and Paladins'],
    tension: 'Other churches and some guilds dislike devotees, and tithes cost Gold.',
  },
  {
    id: 'influence', name: 'Influence', desc: 'Political power you can spend.', scope: 'global', min: 0, max: 100000, start: 0, spendable: true,
    sources: ['Each season from titles, land and guild rank', 'Academies, businesses and apprentices in high places', 'Confidant allies'],
    uses: ['Licenses, favors and pardons', 'Council votes and blocking rivals', 'Wars and armies against the Calamity'],
    tension: 'Spending it is how you cash in your other meters; hoarding it gives nothing.',
  },
  {
    id: 'noble_rank', name: 'Noble Rank', desc: 'Your place in the peerage.', scope: 'global', min: 0, max: 6, start: 0,
    ladder: ['Commoner', 'Knight', 'Baron', 'Count', 'Duke', 'Royal', 'Monarch'],
    thresholds: [{ at: 1, label: 'Knighted', desc: 'Land, taxes and your first obligations.' }, { at: 2, label: 'Lord', desc: 'Court events and decrees open.' }, { at: 6, label: 'Crowned', desc: 'Declare war, mobilize kingdoms, or rule as a tyrant.' }],
    sources: ['Royal grants and favor', 'Adoption into a house (never marriage)', 'Conquest'],
    uses: ['Land and taxes', 'Decrees', 'Levies against rivals and the Calamity'],
    tension: 'Obligations, intrigue and assassination risk grow with each rank.',
  },
  {
    id: 'social_class', name: 'Social Class', desc: 'Wealth and lifestyle, separate from any title.', scope: 'global', min: 0, max: 6, start: 2,
    ladder: ['Destitute', 'Peasant', 'Commoner', 'Burgher', 'Gentry', 'Noble', 'Royal'],
    sources: ['Wealth and property', 'Lifestyle spending', 'Guild rank'],
    uses: ['Who will talk to you and where you can go', 'Prices', 'Which events can happen'],
    tension: 'Lifestyle upkeep is due every season, and dropping a class costs Prestige.',
  },
  {
    id: 'reputation', name: 'Reputation', desc: 'How a region (or faction, keyed "faction:<id>") regards you.', scope: 'keyed', keyKind: 'region', min: -100, max: 100, start: 0,
    decay: { perSeason: 1, toward: 0 },
    thresholds: [
      { at: -50, label: 'Hated', desc: 'Guards attack on sight; merchants refuse you.' },
      { at: 30, label: 'Liked', desc: 'Discounts and local contracts.' },
      { at: 70, label: 'Beloved', desc: 'Locals hide and help you.' },
    ],
    sources: ['Deeds in that region', 'Work for that faction', 'Your race’s welcome there'],
    uses: ['Prices', 'Guards and licenses', 'Allies’ willingness'],
    tension: 'Helping one faction usually hurts a rival faction.',
  },
  {
    id: 'guild_rank', name: 'Guild Rank', desc: 'Standing in a guild: 0 = not a member, then its ranks (the Adventurers’ Guild runs F to S).', scope: 'keyed', keyKind: 'guild', min: 0, max: 12, start: 0,
    ladder: ['Not a member', 'Rank 1', 'Rank 2', 'Rank 3', 'Rank 4', 'Rank 5', 'Rank 6'],
    sources: ['Guild contracts', 'Feats', 'Promotion trials'],
    uses: ['Guild services, shop and trainers', 'Influence each season', 'Leading the guild at rank 6'],
    tension: 'Dues and duties, and rival guilds turn hostile.',
  },
  {
    id: 'legacy', name: 'Legacy', desc: 'What this life will leave behind. Banked into meta Legacy when the run ends.', scope: 'global', min: 0, max: 100000, start: 0,
    sources: ['Feats', 'Depth reached (dungeons, mastery, Martial Level)', 'Win paths and years survived'],
    uses: ['Meta unlocks: classes, races, backgrounds, relics, regions…', 'Talent rerolls and starting recipes'],
    tension: 'Banked only when the run ends, so the deepest (riskiest) lives pay the most.',
  },
]);
