# Phase 1 progress report (partial)

Implements part of roadmap Phase 1 (Core foundations) on the 2.0.0-alpha source.

## Done
- **Phase 0 baseline**: on this machine `npm ci`, `tsc --noEmit` and all 420 vitest tests passed before any change.
- **Minute calendar** (`src/core/clock.ts`): one continuous clock with minute precision. The four blocks per season are now a planning layer (a block is 22.5 days); `advanceMinutes` counts every block and season boundary exactly once. Added `totalMinutes`, `calendar`, `formatTime` and `formatDuration`.
- **Action durations**: `ActionDef.minutes` (a number or a function of context) replaces `slots` when given. `ActionView` now carries `minutes`.
- **Planned blocks**: `runPlannedBlock(s, id, params, times)` repeats an action and stops on an event, a refusal, a mode change or the end of the run.
- **Mode registry** (`src/core/modes.ts`): the mode is derived from state, enforced in `doAction`/`actionView` (so a direct call is refused too) and stored in `s.gameMode`. There are three modes:
  - `world`
  - `dungeon`: only dungeon actions are allowed, so travel is refused mid-delve and the panic flight by travelling is gone. Pace is 0.5.
  - `academy`: pace 0.35. It does not restrict actions yet; that comes with Phase 4.
- **Story-pace doom clock**: the Calamity is rolled at run start, but doom stays at 0 until the trigger age (15–22, peaking at 18–21, about 6% at 15–16). The trigger age comes from its own seed-derived RNG stream. Foreshadowing is logged a year before. Doom accrues `perSeason × (story-pace minutes / season minutes)`. Before the trigger, positive doom effects bring the trigger age 1 year earlier.
- **Save v2 → v3 migration**: adds the minute field and the mode. Existing v2 runs count their Calamity as already started.
- **Tests**: 10 new tests in `src/core/__tests__/foundations.test.ts`. 6 old tests asserted that doom runs from the first day or that travel ends a delve; they were updated to the new rules. 430/430 pass, and typecheck and build pass.

## Done in the second pass
- **Durations**: actions that used to cost no time now take 15 minutes (`QUICK_ACTION_MINUTES`); "Let the season pass" takes none. Travel now takes real journey time: 6 days on foot per unit of road distance (`travelMinutes`), so a 1-step trip is 6 days instead of a 22.5-day block. Flying on a beast is 4 times faster.
- **Gifts**: the 9 purchasable "talent" perks are now **Gifts**. The content type, the hero field (`hero.gift`), backgrounds, conditions, creation, the UI and the tests were all renamed. "Talent" now means the seven-level discipline potential.
- **Character model** (`src/core/character.ts`), stored at `hero.char`:
  - level, XP and unspent stat points; an `allocate_stat` action allocates them
  - seven-level talent per discipline (`TALENT_LEVELS`, `TALENT_MULT`, hidden until `revealTalent`)
  - discipline affinities, traits (tier and awakened), achievements and an education record
  - age stages (`ageStage`, bands 0–3, 4–6, 7–9, 10–13, 14–16, 17+)
  - new effects `charXp`, `achievement` and `revealTalent`; new conditions `ageStage` and `charLevel`
  - Discipline XP also gives character XP at half weight. Combat XP weight (0.5) is below study (1) and research (1.2).
- **Unique-item registry** (`src/core/uniques.ts`):
  - each life places every artifact at a location chosen from a seed-derived stream, so placement differs per life
  - the registry records place, owner, state (`placed`, `owned`, `sold`, `transferred`, `lost`, `destroyed`) and history
  - the `artifact` effect refuses a second copy from any source; removing an owned artifact records it as transferred or sold
  - exploring where an artifact lies has a 20% chance to uncover it
- **Save v3 → v4**: `talent` becomes `gift`; the character model is added, with the starting level taken from existing discipline ranks.
- **Tests**: 17 foundation tests; 437/437 pass. Typecheck and build pass.

## Item system (third pass)
- `src/core/items.ts`: one `ItemView` shape for every item the hero holds, with ref, definition, quantity, quality, condition, value, rarity, uniqueness, equipped state, legality, uses (`sell`, `equip`, `consume`, `craft`, `research`, `donate`, `study`) and provenance.
- Each system registers an `ItemHolder`:
  - core stacks
  - smithing gear and materials (`systems/smithing/items.ts`)
  - alchemy potions and ingredients (`systems/alchemy/items.ts`)
- Storage stays where each system keeps it. Core lists, prices and sells through the holders.
- **Sell anything**: the `sell_item` action (30 minutes, needs a market or a town) sells any holder's item, using that system's market rules (smithing gluts, alchemy saturation). Illegal goods still need a fence (`alchemy_sell`). Selling a unique records it as sold in the registry, so it can never return as a second copy.
- Provenance: new core stacks record origin, turn and place. New gear records whether it was forged or acquired, who made it, when and where, and starts at full condition. Artifacts use the unique registry's history.
- Remaining limitation: ordinary stacks share one quality and condition. Separate instances per stack are left for Phase 7 (items, equipment and loot).

## Simulator check (24 runs per bot, same seeds, `--meta all`)
| bot | baseline win | now win | baseline outcomes → now |
|---|---|---|---|
| sensible_wizard | 20.8% | 29.2% | calamity losses 8 → 6 |
| sensible_swordsman | 41.7% | 58.3% | calamity losses 11 → 6 |

No crashes. Win rates rise because the doom clock now starts at age 15–22 and runs slower in dungeons and academies. Tuning is left for Phase 13. Expect it to change again once lives start at birth (Phase 2).

## Not done yet (remaining Phase 1 scope)
- Per-action durations for the remaining block-cost actions (study, crafting, contracts), which still cost whole blocks until the study model arrives in Phase 3.
- Merging the three inventories (core stacks, smithing gear, alchemy maps) into one instance-based item system with quality, condition and provenance on every item (§5.4). The unique registry covers artifacts only so far.
- Meta-state migration. v2 fixture saves from real play (several classes, mid-delve, enrolled student, guild member).
- A full simulator re-baseline (`--all --runs 200`); only the two bots above were compared.
- README still describes the old layout.
