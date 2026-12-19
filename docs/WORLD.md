# World bible & shared ids (Phase 3)

The world skeleton is already in `src/data/world/` (regions, locations, routes, deities, factions). **Ids in this file are
canon.** If your brief says you OWN a list below, you must define every id in it (you may add more). Anyone may
REFERENCE any id in this file. Referencing an id that is neither in this file nor defined by you is a bug (boot fails).

## Map (fixed)
```
             skaldhold(C,T2) — wolfpine(W,T2)
                 |
             frostford(t,T1)
                 | 2
 thornvale(t)—2—millbrook(t,T1)—1—ALDERMERE(capital C,T3)—1—greywood(W,T1)—2—bonegate(S,T3, Underworld gate)
   |                |2                 | 2                                     |
 lumenhal(C,T2)   coralreach(t)       cinderpass(t,T2)                    duskhallow(C,T3, Underworld)
   |                |                    |                                     |
 deepwood(W,T2)   saltmere(C,T2)       hammerdeep(C,T2)                   river_of_ash(W,T4)
                    |                    |
                  mangrove_mire(W,T2)  ashen_slopes(W,T3)
```
Regions: `heartlands` (Aldermere, Millbrook, Greywood) · `northmarch` (Skaldhold, Frostford, Wolfpine) · `sylvara`
(Lumenhal, Thornvale, Deepwood) · `ironpeaks` (Hammerdeep, Cinderpass, Ashen Slopes) · `tidelands` (Saltmere,
Coralreach, Mangrove Mire) · `underworld` (Duskhallow, Bonegate, River of Ash). Grand Colosseum: Aldermere (`grand_arena`).

Deities: `solenne` (sun/law/healing; Holy Order) · `morrowen` (death/Underworld) · `verdana` (wilds/beasts) · `ferrum` (forge).
Factions: `crown_of_aldermere`, `order_of_dawn_faction`, `clans_of_northmarch`, `sylvan_court`, `deep_holds`, `tide_consortium`, `pale_court`.

## Owned id lists

**Races & backgrounds agent** — races: `human`, `elf`, `dwarf`, `orc`, `halfling`, `beastfolk` (lineages `feline`, `lupine`,
`ursine`), `dragonkin`; unlockable: `clanborn`, `gnome`, `goblin`, `giantkin`, `tidefolk`, `skyfolk`, `fae_touched`, `hellborn`,
`forged`, `lizardfolk`, and Undead (realm `underworld`): `revenant`, `wight`, `ghoul`.

**Calamities & chains agent** — calamities: `lich_ascendant`, `void_rift`, `dragon_war`, `plague_of_silence`; their counter
chains: `chain_lich`, `chain_void`, `chain_dragon`, `chain_plague`.

**Guilds, academies & items agent** — guilds: `adventurers_guild`, `mages_conclave`, `blademasters_hall`, `beastmasters_lodge`,
`alchemists_circle`, `smiths_forge`, `merchants_consortium`, `shadowhand`, `order_of_dawn`, `necromancers_court` (underworld).
Academies: `royal_arcanum` (magic, aldermere), `skald_dojo` (martial, skaldhold), `starlight_conservatory` (beast, lumenhal),
`anvil_college` (smithing, hammerdeep), `tidewright_college` (alchemy, saltmere), `ossuary_athenaeum` (magic, duskhallow).
Items: `torch`, `rations`, `rope`, `lantern` (tag light), `lockpicks` (tag lockpicks), `climbing_gear` (tag climbing_gear),
`veil_amulet` (tag veil), `underworld_writ` (tag underworld_passage), `grave_salts` (tag undead_heal), `holy_symbol`,
`map_fragment`, `old_tome` (tag tome:fire), `forbidden_codex` (tag forbidden_text), `reagent_pouch` (tag reagent), `fine_wine`,
`pearl`, `gemstone`, `silver_ring`, `letter_of_introduction`, `bounty_notice`, `guild_token`.

**Dungeons agent** — enemies (level): `bandit` 1, `wolf` 1, `giant_rat` 1, `skeleton` 1, `cutpurse` 1, `town_guard` 2,
`bandit_captain` 2, `dire_wolf` 2, `grave_ghoul` 2, `cultist` 2, `frost_wolf` 2, `bog_lurker` 2, `knight` 3, `duelist` 3,
`assassin` 3, `troll` 3, `wraith` 3, `dragon_cultist` 3, `ash_salamander` 3, `sea_serpent` 4, `ogre_warlord` 4,
`lich_acolyte` 4, `wyvern` 4, `void_spawn` 4, `young_dragon` 5, `death_knight` 5.
Loot tables: `loot_t1` … `loot_t6`, `loot_bandit`, `loot_beast`, `loot_undead`, `loot_arcane`.

**Beasts agent** — beasts usable in events/taming: `ash_hound`, `meadow_hawk`, `mossback_boar`, `snow_lynx`, `river_otter`,
`ember_salamander`, `moon_moth`, `thunder_ram`, `shadow_cat`, `coral_drake`, `bone_raven`, `glimmer_fox`.

**Alchemy agent** — ingredients: `emberroot`, `silverleaf`, `bloodmoss`; recipes: `healing_draught`, `stamina_tonic`,
`antidote`, `mana_tonic`; potions: `healing_draught`, `stamina_tonic`, `antidote`, `mana_tonic`, `glow_draught` (tag light),
`fire_bomb`, `sleeping_draught`, `beast_feed` (tag beast_feed), `veil_elixir` (tag veil), `philosophers_stone`, `elixir_of_life`.

**Smithing agent** — material: `iron`; weapons: `iron_sword`, `smith_hammer`, `steel_sword`, `hunting_bow`, `iron_spear`,
`oak_staff`, `dagger`, `battle_axe`, `greatsword`, `war_hammer`.

**Martial agent** — styles: `flowing_river` (sword), `iron_mountain` (greatsword), `gale_step` (sword), `red_ember` (axe),
`moonless_edge` (dagger), `thunder_spear` (spear), `hawk_eye` (bow), `open_palm` (unarmed).

**Feats & titles agent** — feats (some already exist in `src/data/standing/feats.content.ts`: `made_a_name`, `knighted`,
`beloved`, `paragon`, `dread_name`, `jailbreak` — keep, don't duplicate): `first_blood`, `named_slayer`, `city_saved`,
`royal_tournament`, `arena_champion`, `pack_leader`, `recipe_discovered`, `unique_forged`, `epic_tamed`,
`underworld_survivor`, `apprentice_master`, `lord_toppled`, `calamity_stopped`, `dungeon_delver`, `deep_delver`.

**Magic schools** already exist (`src/data/magic/schools.content.ts`), ids: fire, water, earth, air, lightning, ice, nature,
light, shadow, healing, illusion, enchantment, metal, sound, blood, necromancy, summoning, mind, divination, warding,
gravity, space, spirit, curse, runecraft, dragon, time, void, fate, creation.
Spell utility tags (use in `show: { spell: 'tag:<tag>' }`): light, veil, blink, rewind, gravity_open, dig, featherfall, purify,
scry, ward, charm, speak_dead, water_breathing, fly, summon_mount.

## Conventions
- Event deck keys: location id, region id, `kind:city|town|wild|special|settlement`, `realm:surface|underworld`, `any`,
  `road`, `chain`, plus system decks documented in each `src/systems/*/NOTES.md` (e.g. `fame_high`, `guards`, `bounty`,
  `rival:<npc>`, `nemesis`, `rumor`, `club:<id>`, `academy:<id>`, `guild:<id>`, `dungeon:<id>`, `arena_suspicion`, `beasts`).
- Wild encounters with tameable beasts: set flag `encounter:<beastId>` (beasts NOTES).
- Use `{ op: 'loot', table: 'loot_tN' }` rather than hand-listing rewards where it fits.
- Gold scale: a commoner earns ~10–20 gold/season; a fine weapon ~60; a Unique ~600+; tuition 40–200/season.
- No romance, marriage or children anywhere. No trademarked names from other games. *(Current rule for content: add none. Long-term design retains these possibilities, not authorised for implementation; see CLAUDE.md.)*
