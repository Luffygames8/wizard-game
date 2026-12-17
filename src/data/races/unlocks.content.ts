/**
 * Meta unlocks for races, backgrounds and the Dragon Dreamer talent (§3 meta progression).
 * Costs are in Legacy. A careful losing life banks roughly 40–100 Legacy (years ×2, discoveries, Fame, deeds), a win
 * 150+, so: tier 1 (40–60) after a run or two, tier 2 (70–90) a few runs in, tier 3 (110–160) mid-campaign.
 * The Undead form a chain: Revenant first, then Wight and Ghoul. Race presets require their race.
 */
import { content } from '../schemas';

export default content('metaUnlock', [
  // ---------------------------------------------------------------- races
  { id: 'race_clanborn', name: 'Race: Clanborn', kind: 'race', target: 'clanborn', cost: 40,
    desc: 'The frost-hardened clans of the Northmarch, bound by oath and feud.' },
  { id: 'race_gnome', name: 'Race: Gnome', kind: 'race', target: 'gnome', cost: 50,
    desc: 'Long-lived tinkerers with a gift for alchemy, smithing and illusion.' },
  { id: 'race_goblin', name: 'Race: Goblin', kind: 'race', target: 'goblin', cost: 50,
    desc: 'Short, fast lives: quick learners and hagglers whom every guard watches.' },
  { id: 'race_lizardfolk', name: 'Race: Lizardfolk', kind: 'race', target: 'lizardfolk', cost: 70,
    desc: 'Cold-blooded swamp hunters of the Tidelands mires.' },
  { id: 'race_tidefolk', name: 'Race: Tidefolk', kind: 'race', target: 'tidefolk', cost: 70,
    desc: 'Sea people of the southern ports, strong in Water magic.' },
  { id: 'race_giantkin', name: 'Race: Giantkin', kind: 'race', target: 'giantkin', cost: 90,
    desc: 'Huge, mighty and very expensive to feed.' },
  { id: 'race_skyfolk', name: 'Race: Skyfolk', kind: 'race', target: 'skyfolk', cost: 90,
    desc: 'Winged cliff-dwellers: swift, Air-gifted and fragile.' },
  { id: 'race_fae_touched', name: 'Race: Fae-touched', kind: 'race', target: 'fae_touched', cost: 110,
    desc: 'Changelings of the fae: glamour, long life and an iron weakness.' },
  { id: 'race_hellborn', name: 'Race: Hellborn', kind: 'race', target: 'hellborn', cost: 120,
    desc: 'An infernal bloodline: fireproof, feared and hated by the Order of Dawn.' },
  { id: 'race_forged', name: 'Race: Forged', kind: 'race', target: 'forged', cost: 130, requires: ['race_gnome'],
    desc: 'Living constructs of brass and spark. Gnome makers first learned how to wake them.' },
  { id: 'race_revenant', name: 'Undead: Revenant', kind: 'race', target: 'revenant', cost: 150,
    desc: 'Opens the Undead and the Underworld: a returned warrior who starts in Duskhallow.' },
  { id: 'race_wight', name: 'Undead: Wight', kind: 'race', target: 'wight', cost: 160, requires: ['race_revenant'],
    desc: 'A cold scholar of the dead, born to Necromancy.' },
  { id: 'race_ghoul', name: 'Undead: Ghoul', kind: 'race', target: 'ghoul', cost: 140, requires: ['race_revenant'],
    desc: 'A hungry survivor of the grave-pits: alchemy, carrion beasts and an iron stomach.' },

  // ---------------------------------------------------------------- backgrounds
  { id: 'bg_clan_shieldbearer', name: 'Preset: Clan Shieldbearer', kind: 'background', target: 'clan_shieldbearer', cost: 25,
    requires: ['race_clanborn'], desc: 'A Clanborn Swordsman sent south with spear, honor and a feud.' },
  { id: 'bg_risen_sentinel', name: 'Preset: Risen Sentinel', kind: 'background', target: 'risen_sentinel', cost: 30,
    requires: ['race_revenant'], desc: 'A Revenant Swordsman who died holding the Bonegate.' },
  { id: 'bg_ossuary_scribe', name: 'Preset: Ossuary Scribe', kind: 'background', target: 'ossuary_scribe', cost: 30,
    requires: ['race_wight'], desc: 'A Wight Wizard of the Ossuary Athenaeum, with a forbidden codex.' },
  { id: 'bg_gravewatch', name: 'Upbringing: Gravewatch', kind: 'background', target: 'gravewatch', cost: 60,
    desc: 'Living lamp-keepers of the Bonegate: begin in the Underworld with a writ and access to Necromancy.' },

  // ---------------------------------------------------------------- talents (referenced by creation content)
  { id: 'talent_dragon_dreamer', name: 'Talent: Dragon Dreamer', kind: 'reroll', target: 'dragon_dreamer', cost: 80,
    desc: 'Adds the Dragon Dreamer talent (+2 Willpower, +10% Magic XP) to character creation.' },
]);
