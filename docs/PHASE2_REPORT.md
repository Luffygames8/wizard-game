# Phase 2 report — game systems

All 12 systems are built, installed together, and tested: **406 tests pass** (core 63, systems 349),
typecheck is clean, the production build works, and the shipped content validates with every system loaded.

| Agent | Folder | Spec | Tests | Highlights |
|---|---|---|---|---|
| A | `creation` | §2, §4 | 24 | 5 core classes, 7 power systems (paced so the top of your main system takes most of a life), talents, flaws, family statuses, 12 win paths, beast-slot cap, cross-training |
| B | `magic` | §5 | 19 | 30 schools on an affinity web, breakthrough trials with deadly backlash at T4–5, Divination exact odds, utility spells (Veil, Light, Rewind…) |
| C | `martial` | §6 | 36 | Martial Level 1–10 with trials, styles, techniques, Honor gating and dishonor lock, Sword Saint only by deliberate choice |
| D | `alchemy` | §7 | 27 | experimentation by ingredient properties, toxicity and sickness, market saturation, illegal goods, apothecary, Philosopher's Stone / Elixir win |
| E | `smithing` | §8 | 30 | forge with upkeep, Unique weapons over seasons with catalyst-biased abilities, NPC commissions by friendship tier, sentient and calamity-tied ancient weapons, Legendary win |
| F | `beasts` | §9, §2.5 | 24 | party caps (Tamer 6, others 1, keystones), taming, eggs and breeding, bond-based evolution branching by Morality, food upkeep, illegal beasts |
| G | `standing` | §11, §12, §15 | 48 | feats → Fame, titles needing Fame + feats, gameplay for all 12 meters, nobility with obligations and decrees, arrest/trial/prison/execution, coronation win |
| H | `social` | §13, §14 | 30 | NPC generation, relationship tiers with real actions, hostile NPCs act on their own, decay and betrayal, apprentices and the lineage tree, founding institutions |
| I | `institutions` | §10, §16, §17 | 29 | academies (any age), guilds with ranks/dues/politics, contracts accepting ANY qualifying school/style/potion/beast/ally |
| J | `dungeons` | §18 | 26 | seeded floors from room decks, supplies, carried loot and extraction, companions who can die, first-clear feats |
| K | `arena` | §19 | 33 | fight cards with a house margin (blind betting ≈ −8% EV; with full information ≈ +3%), scouting, fixing, brackets, royal tournament, Grand Champion |
| L | `combat` | §3 | 23 | planned or automatic tactics, all systems feed stats/options/allies, deadly fights, 16 lasting injuries, assassins |

## Integration fixes applied
- Core barrel no longer loads every system; boot sorts modules safely.
- Combat now accepts arena fighters and beasts as opponents (no duplicate enemy entries needed).
- Feat Legacy was counted twice at run end — fixed.
- Martial Level now extends lifespan (aging reads the `lifespan:bonus` modifier).
- Catch-all meter hooks now receive the meter id.
- A duplicate injury (`frostbitten_fingers`) defined by both magic and combat — merged.
- Schema additions: `School.exclusive`, `Region.laws.transmutation`, `DungeonRoom.choices` may be empty, `Capability.techniqueTag`.
- New cross-system smoke test: every class plays 300 random actions × 2 seeds with all systems installed.

## Deferred schema requests (optional, for Phase 3 when content needs them)
`Decree.duration/repeals`, `Title.influence`, `Technique.cost`, `Injury.tags/weight`, `Enemy.tags/themes`, a `supply` op,
a `forge` op and `material` condition, `Academy.courses[].minCredits`, `Guild.kind`, `ArenaFighter.npc`, `Potion.power`,
multi-tag `Spell.utility`, `combat.onFlee`, `betray.by`. Each system has a working fallback today; see its `NOTES.md`.

## Design decisions made by agents (easy to change)
- Lineage win requires a founded academy/order **and** a 3-generation tree (spec §3). Toggle: `LINEAGE_WIN_REQUIRES_FOUNDING` in `src/systems/social/config.ts`.
- Becoming Monarch doesn't win by itself; a Coronation needs legitimacy (Reputation 30+, or a tyrant with Infamy 80+).
- Magic's Rewind is lost if you reload a save (kept out of saves to keep them small).
- A Wizard without spells loses most fights; combat balance waits for Phase 4.

## What Phase 3 (content) needs
Every system's `NOTES.md` lists exact ids and conventions. In short: regions and locations (none exist yet, so the dev
shell can't start a run until Phase 3), races (7 launch + unlockables incl. Undead), backgrounds, spells, styles and
techniques, ingredients/potions/recipes, materials/weapons/abilities/ancient weapons, beasts/eggs, guilds, academies,
contracts, enemies, loot tables, dungeons and rooms, arena fighters/events, feats, deities, calamities, chains, events,
NPCs, and the ids referenced by class starting kits (listed in `src/systems/creation/NOTES.md` §4).
