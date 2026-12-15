import { content } from '../../schemas';
import { hp, san, cor, honor, infamy, moral, court, rep, flag, item, loot, doom, piety, influence, prestige } from './uw';

/** Underworld contracts: 12 in Duskhallow, 6 at the Bonegate. Base pay and XP are automatic. */
const FIGHT = { id: 'fight', label: 'Put down the restless dead', anyOf: [{ martialLevel: 2 }, { school: '*', rank: 2 }, { beastAbility: 'guard' }, { ally: { role: 'guard' } }] };
const LIGHT = { id: 'light', label: 'A light against the dark', anyOf: [{ itemTag: 'light' }, { spellTag: 'light' }, { potion: 'glow_draught' }], optional: true };
const DEATH_LORE = { id: 'death_lore', label: 'Command or bind the dead', anyOf: [{ school: 'necromancy', rank: 2 }, { school: 'spirit', rank: 2 }, { spellTag: 'speak_dead' }, { school: 'warding', rank: 2 }] };
const SNEAKY = { id: 'stealth', label: 'Go unseen', anyOf: [{ style: 'moonless_edge', rank: 1 }, { school: 'illusion', rank: 2 }, { spellTag: 'veil' }, { itemTag: 'veil' }, { beastAbility: 'scout' }] };
const TALK = { id: 'talk', label: 'Smooth words among the dead', anyOf: [{ school: 'mind', rank: 2 }, { spellTag: 'charm' }, { ally: { role: 'noble', minTier: 'friend' } }, { itemTag: 'underworld_passage' }] };

export default content('contract', [
  // ------------------------------------------------------------------ Duskhallow (12)
  {
    id: 'uw_c_lantern_patrol', title: 'Lantern Watch Patrol', desc: 'Walk the night canals with the Lantern Watch and clear the alleys of feral ghouls.',
    type: 'hunt', locations: ['duskhallow'], requirements: [FIGHT, LIGHT], dc: 14, slots: 2, pay: 25, risk: 2,
    outcomes: { success: [court(3)], crit: [court(5), { op: 'rel', npc: 'uw_captain_rusk', amount: 4 }], fail: [rep(-2)] },
  },
  {
    id: 'uw_c_escort_lord', title: 'A Lord\'s Pleasure Barge', desc: 'Guard a Pale Court lord on a pleasure cruise down to the River of Ash, where things bite.',
    type: 'escort', locations: ['duskhallow'], requirements: [FIGHT, { id: 'manners', label: 'Court manners', anyOf: [{ ally: { role: 'noble' } }, { school: 'mind', rank: 1 }, { martialLevel: 3 }], optional: true }],
    dc: 16, slots: 2, pay: 45, risk: 3,
    outcomes: { success: [court(5), influence(2)], fail: [court(-6), hp(-5)] }, abandon: [court(-5)],
  },
  {
    id: 'uw_c_missing_tithe', title: 'The Missing Tithe', desc: 'A tithe of souls owed to the Bone Throne never arrived. Find out who skimmed it.',
    type: 'investigate', locations: ['duskhallow'], requirements: [DEATH_LORE, { id: 'wits', label: 'Follow the ledgers', anyOf: [{ school: 'divination', rank: 1 }, { spellTag: 'scry' }, { ally: { role: 'scholar' } }, { beastAbility: 'detect_lies' }] }],
    dc: 17, slots: 2, pay: 40, risk: 2,
    outcomes: { success: [court(6), flag('uw_knows_soul_buyers', true)], crit: [court(8), influence(4)], fail: [court(-3)] },
  },
  {
    id: 'uw_c_canal_exorcism', title: 'Canal Exorcism', desc: 'A drowned spirit is capsizing barges on the Third Canal. Calm it, bind it or banish it.',
    type: 'ward', locations: ['duskhallow'], requirements: [DEATH_LORE, LIGHT], dc: 15, slots: 1, pay: 30, risk: 2,
    outcomes: { success: [piety(3), rep(2)], fail: [san(-8)] },
  },
  {
    id: 'uw_c_mend_the_dead', title: 'Mending at the Bone Hospice', desc: 'The Bone Hospice needs hands to mend cracked revenants: salts, rites and rivets.',
    type: 'heal', locations: ['duskhallow'], requirements: [{ id: 'mend', label: 'Mend dead flesh', anyOf: [{ school: 'necromancy', rank: 1 }, { alchemyRank: 2 }, { itemTag: 'undead_heal' }, { smithRank: 2 }] }],
    dc: 13, slots: 2, pay: 22, risk: 1,
    outcomes: { success: [moral(2), rep(2)], fail: [moral(-1)] },
  },
  {
    id: 'uw_c_ossuary_tutor', title: 'Tutor at the Ossuary', desc: 'The Ossuary Athenaeum needs a tutor for first-year skulls. They do not fidget. They do not learn quickly either.',
    type: 'tutor', locations: ['duskhallow'], requirements: [{ id: 'teach', label: 'Expertise worth teaching', anyOf: [{ school: '*', rank: 3 }, { alchemyRank: 3 }, { martialLevel: 4 }] }],
    dc: 14, slots: 2, pay: 30, risk: 0,
    outcomes: { success: [prestige(2), { op: 'rel', npc: 'uw_magister_orvane', amount: 3 }], fail: [prestige(-1)] },
  },
  {
    id: 'uw_c_bone_forge_order', title: 'Cold-Forged Halberds', desc: 'The Pale Court orders a rack of cold-forged halberds for the throne guard.',
    type: 'forge', locations: ['duskhallow'], requirements: [{ id: 'smith', label: 'Smith the order', anyOf: [{ smithRank: 2 }, { ally: { role: 'smith', minTier: 'friend' } }] }],
    dc: 15, slots: 3, pay: 55, risk: 1,
    outcomes: { success: [court(4)], crit: [court(6), prestige(3)], fail: [court(-3)] },
  },
  {
    id: 'uw_c_soul_smuggling', title: 'A Crate of Jars', desc: 'Carry a crate of unregistered souls past the Lantern Watch to Mother Quill. Do not open it. Do not listen to it.',
    type: 'smuggle', locations: ['duskhallow'], requirements: [SNEAKY], dc: 16, slots: 1, pay: 50, risk: 3, illegal: true,
    outcomes: { success: [moral(-6), { op: 'rel', npc: 'uw_mother_quill', amount: 5 }], fail: [court(-8), cor(2)] }, abandon: [{ op: 'rel', npc: 'uw_mother_quill', amount: -10 }],
  },
  {
    id: 'uw_c_court_whisper', title: 'Between Two Houses', desc: 'Two Pale Court houses have feuded for two hundred years. Carry terms between them without starting a war.',
    type: 'diplomacy', locations: ['duskhallow'], requirements: [TALK], dc: 17, slots: 2, pay: 45, risk: 2,
    outcomes: { success: [court(6), influence(3)], fail: [court(-6)] },
  },
  {
    id: 'uw_c_rival_lord', title: 'A Quiet Ending', desc: 'The Necromancers\' Court wants a rival lord unmade: soul and all. It must look like the rot.',
    type: 'assassinate', locations: ['duskhallow'], guild: 'necromancers_court', minGuildRank: 3, illegal: true,
    requirements: [SNEAKY, { id: 'unmake', label: 'Unmake the dead', anyOf: [{ school: 'necromancy', rank: 3 }, { school: 'curse', rank: 3 }, { style: 'moonless_edge', rank: 3 }] }],
    dc: 20, slots: 2, pay: 120, risk: 4,
    outcomes: { success: [moral(-12), infamy(3)], fail: [court(-15), hp(-15)] }, abandon: [infamy(2)],
  },
  {
    id: 'uw_c_raise_the_guard', title: 'Raise the Ossuary Guard', desc: 'Raise and bind skeletons from the old ossuaries to stand guard for the Necromancers\' Court.',
    type: 'research', locations: ['duskhallow'], guild: 'necromancers_court', minGuildRank: 1,
    requirements: [{ id: 'raise', label: 'Raise the dead', anyOf: [{ school: 'necromancy', rank: 2 }, { school: 'summoning', rank: 2 }] }],
    dc: 15, slots: 2, pay: 35, risk: 2,
    outcomes: { success: [cor(1)], crit: [{ op: 'guildRep', amount: 5 }], fail: [cor(3), hp(-6)] },
  },
  {
    id: 'uw_c_arena_fix', title: 'A Head That Falls Off', desc: 'Make sure the skeleton champion of the Ossuary Pit loses its head in round three. Literally.',
    type: 'arena_fix', locations: ['duskhallow'], illegal: true,
    requirements: [{ id: 'fix', label: 'Rig the bout', anyOf: [{ school: 'necromancy', rank: 1 }, { school: 'illusion', rank: 2 }, { style: 'moonless_edge', rank: 1 }, { ally: { role: 'gladiator' } }] }],
    dc: 15, slots: 1, pay: 60, risk: 3,
    outcomes: { success: [honor(-5)], fail: [honor(-5), infamy(5), court(-5)] },
  },
  // ------------------------------------------------------------------ Bonegate (6)
  {
    id: 'uw_c_gate_watch', title: 'Hold the Gate', desc: 'Stand a watch on the Bonegate wall beside Gatewarden Sable\'s knights.',
    type: 'bodyguard', locations: ['bonegate'], requirements: [FIGHT, LIGHT], dc: 14, slots: 2, pay: 28, risk: 2,
    outcomes: { success: [honor(2), { op: 'rel', npc: 'uw_warden_sable', amount: 3 }], fail: [hp(-6)] },
  },
  {
    id: 'uw_c_guide_pilgrims', title: 'Mourners on the Stair', desc: 'Lead a party of living mourners down to Duskhallow to visit their dead, and bring every one of them back.',
    type: 'escort', locations: ['bonegate'], requirements: [{ id: 'light', label: 'Light the stair', anyOf: [{ itemTag: 'light' }, { spellTag: 'light' }, { potion: 'glow_draught' }] }, { ...FIGHT, optional: true }],
    dc: 15, slots: 2, pay: 35, risk: 2,
    outcomes: { success: [moral(3), { op: 'rel', npc: 'uw_guide_elsa', amount: 4 }], fail: [moral(-3), san(-8)] },
  },
  {
    id: 'uw_c_hunt_escapee', title: 'The One That Got Out', desc: 'A wraith slipped through the Gate and is haunting a village on the surface road. Bring it back, or end it.',
    type: 'hunt', locations: ['bonegate'], requirements: [DEATH_LORE, FIGHT], dc: 17, slots: 3, pay: 50, risk: 3,
    outcomes: { success: [honor(2), doom(-1)], crit: [honor(3), doom(-2)], fail: [san(-10)] },
  },
  {
    id: 'uw_c_seal_cracks', title: 'Mortar for the Arch', desc: 'Help the dead masons seal cracks in the Bonegate arch before the cold beneath seeps out.',
    type: 'ward', locations: ['bonegate'], requirements: [{ id: 'seal', label: 'Seal the stone', anyOf: [{ school: 'warding', rank: 2 }, { school: 'earth', rank: 2 }, { school: 'runecraft', rank: 1 }, { smithRank: 2 }] }],
    dc: 16, slots: 2, pay: 40, risk: 2,
    outcomes: { success: [doom(-1), court(2)], fail: [doom(1)] },
  },
  {
    id: 'uw_c_smuggle_veils', title: 'Veils for the Dead', desc: 'Carry a satchel of stolen veil amulets past the Gatewarden for Lisk Inkfinger.',
    type: 'smuggle', locations: ['bonegate'], illegal: true, requirements: [SNEAKY], dc: 16, slots: 1, pay: 45, risk: 3,
    outcomes: { success: [{ op: 'rel', npc: 'uw_forger_lisk', amount: 5 }], crit: [item('veil_amulet')], fail: [{ op: 'rel', npc: 'uw_warden_sable', amount: -10 }] },
  },
  {
    id: 'uw_c_capture_ghoul', title: 'Bring Him Back Unharmed', desc: 'A ghoul deserter from the Pale Court is hiding in the Gate\'s crypts. The Court wants him alive, or whatever counts as alive.',
    type: 'capture', locations: ['bonegate'], requirements: [FIGHT, { id: 'track', label: 'Track him in the crypts', anyOf: [{ beastAbility: 'scout' }, { spellTag: 'scry' }, { school: 'divination', rank: 1 }, { martialLevel: 3 }], optional: true }],
    dc: 15, slots: 2, pay: 38, risk: 2,
    outcomes: { success: [court(4), loot('loot_undead')], fail: [court(-3), hp(-5)] },
  },
]);
