# Phase 12: meta progression and the Chronicle

Goal: every life changes the next (spec §6.24, §53–57).

## What changed

### Meta v3 (`src/core/meta.ts`)
- New fields in `MetaState`:
  - `achievements`: achievement id → the run that earned it
  - `totals`: run stats summed over every life
  - `chains`: steps completed per discovery chain
  - `discovered`: revealed unlocks (`unlock:<id>`) and world discoveries
  - `chronicle`: every past character, uncapped
- `migrateMeta` (v2→v3), run by `loadMeta`:
  - owned unlocks and unspent Legacy are kept
  - past runs become the first Chronicle entries
  - the storage key is unchanged
- `recordRun` (still once per run id) calls `metaProgress` and writes a Chronicle entry. An entry holds name, race, calling, outcome, cause, age, world year, Legacy, the life it succeeded, the institution it founded, its deeds, and what it opened.

### Achievements (`src/data/meta/achievements.content.ts`, 19)
- Checked once, on the final state of a life.
- Kinds:
  - one-life achievements, for example A Full Life, Delver, Crowd Favourite, Founder
  - 6 hidden achievements, shown as "???" until earned
  - achievements whose progress counts across lives: Many Lives, A Fortune Across Generations, Every Road
- What an achievement can open:
  - `grants`: gives an unlock outright
  - `reveals`: makes an unlock buyable
  - `world`: adds a world discovery
- New run stats: `victories`, `hiddenFound`, `ancientKnowledge`.

### Discovery chains (`src/data/meta/chains.content.ts`, 2)
- A life completes **at most one step**, so every chain spans several lives.
- **The Star-Watchers:** a great mark → Starfall Hollow (world discovery `star_watchers`) → the Seer's notes (reveals the Starborn Seer).
- **The Deep Kin:** clear a dungeon → the First Forge (world discovery `deep_kin`) → rank 5 in any magic school (reveals the Revenant and grants the Gravewatch upbringing).

### Unlock states and no buying of undiscovered content
- `unlockState` returns one of: `hidden`, `discovered`, `prerequisites` (prerequisites incomplete), `available` or `completed`.
- Any unlock that an achievement or chain step opens must be **discovered in play** before Legacy can buy it.
  - `canBuy` answers "Not yet discovered".
  - Nineteen of the existing unlocks (races, presets, the Dragon Dreamer talent and both hidden classes) now need discovery. The Ashen Pilgrim is granted outright by completing the Ashen Rite.
- Unlocks that nothing opens (ascension, the test fixtures) stay plain Legacy purchases. Legacy is the supplement, not the main route.

### Changes to later worlds
- Every world discovery is seeded into new lives as a `meta:<tag>` flag. Content can test for it with the new condition `metaKnown`.
- A hidden dungeon found in any life is remembered as `ruin:<id>`. In later lives it is `RUIN_MEMORY` (4×) as likely to be found, capped at 90%.
- Successors (Phase 11) inherit the world's flags as well.

### UI
- The Legacy screen has three tabs:
  - **Unlocks:** each with its state and the Legacy cost of the last step; hidden ones show as "Undiscovered".
  - **Achievements:** hidden ones show as "???"; achievements that count across lives show progress; discovery chains show their completed steps.
  - **Chronicle:** every past life with its deeds and what it opened.

### Simulator
- `campaign(opts, lives)` plays lives in a row on one carried meta.
- `SimOpts.carry` records each finished life into that meta.

## Tests
- **No tests were replaced.**
- New tests in `src/core/__tests__/meta.test.ts` (6):
  - v2→v3 migration: unlocks and Legacy kept, runs become Chronicle entries, v3 left alone, round-trip through storage
  - undiscovered content can't be bought; one life's discovery opens it, moving through hidden → available → prerequisites → discovered → completed
  - an accomplishment's grant is given once, and a later life doesn't grant it again
  - achievement progress sums over lives
  - a chain advances one step per life; its world discovery reaches later lives (`metaKnown`) and is never added twice
  - the Chronicle records each life once, with its deeds and its succession
- New tests in `src/systems/lore/meta.test.ts` (2), on the real content:
  - every unlock that an achievement or chain opens exists
  - a ruin found in an earlier life is easier to find in a later one
- **Done when:** "A discovery in one life adds content to a later life; no unlock is granted twice" is covered by the chain and grant tests.
- **Result:** 527 tests pass; typecheck, content validation and build are clean.

## Simulator: a 10-life campaign per bot (seeds 101–110)

| Bot | Wins | Crashes | Achievements | Chains | Unlocks revealed |
|---|---|---|---|---|---|
| `sensible_wizard` | 3 | 0 | 10 | Deep Kin 1/3 | 11 |
| `sensible_swordsman` | 9 | 0 | 11 | Deep Kin 1/3 | 12 |

## Flagged for Phase 13 (balance)
- Several achievements are easy (A Full Life, Wanderer, Saw the End Coming).
- Learned (character level 15) was not earned by the wizard in 10 lives.
- Neither chain got past step 1 in 10 lives. The hidden-dungeon steps depend on hidden-dungeon rates.
- The bots don't spend Legacy, so meta purchases aren't exercised in the simulator.
- Creation still lists undiscovered races as locked, rather than hiding them.
