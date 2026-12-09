# Phase 11: victory continuation and succession

## What changed

### A secured victory
- `endRun(s, 'win', path)` (`src/core/run.ts`) no longer ends the life. It records `s.victory` (path, text, turn and age) and opens the end-or-continue choice (`s.victoryChoice`).
  - Only the first victory of a life is kept; any later win is ignored.
- A death or other loss after a victory ends the life as a **win**: `result.kind 'win'`, with the victory's path and the actual cause of death.
- The new `finishRun` is the only place where a life is closed and Legacy computed, so Legacy is computed **once**, at the true end. `recordRun` still credits each run id only once.
- Years in the Legacy count from the start of the current life (`flags.life_from`), so a successor isn't credited for the mentor's years.

### The end-or-continue choice
- A new `victory` mode (priority 100, the doom clock paused) allows only the actions `victory_end` and `victory_continue`. This is enforced in `doAction`, not only in the UI.
  - `victory_end` closes the life at once as a win.
  - `victory_continue` keeps living with the win secured.
- UI: a "Victory secured" prompt on the Play screen (`End my story here` / `Live on`).

### Succession (`src/systems/succession/index.ts`)
- `successors(s)`: the living, grown (age 16 or over, not `young`) apprentices whose mentor is the hero, best skill first.
- `succeed(prev, npcId, meta)` starts the next life as that apprentice, **in the same world**, with a new run id so that each life's Legacy is credited separately.
- **What carries on (the world and the institution):**
  - one continuous calendar
  - map knowledge, people, the Calamity, storylines, seen events and scheduled events
  - unique items, which stay where they are (owner decision)
  - the institution (`soc.institution`, the `founded` flag) and the businesses
  - the dungeon world state (any open delve is cleared) and the saved loot
  - the mentor's other students, who now look to the successor
- **The successor's own identity:**
  - their own name, race, age and calling
  - their own attributes, resources and starting kit
  - their skills, opened as ranks
  - their innate traits; character level 1
- **Part of the mentor's advantages:**
  - half the gold
  - standing (meters) averaged or halved
  - relationships at half their value and loyalty, with romance tags dropped
  - the carried estate (inventory)
- **What does not pass on:** the mentor's ranks, level, attributes, Marks and Paths, and the personal state of every other system.
- UI: the end screen lists eligible apprentices with their age and skills. "Continue as …" starts the next life.

### Save
- `SAVE_VERSION` 11. Migration v10→v11 bumps the version; existing saves carry no open victory.

### Simulator bots
- `Bot.chooseVictory` is new. Sensible bots end the story at the victory, which keeps metrics comparable with earlier phases. The random bot flips a coin, so the live-on path gets exercised.
- The simulator loop handles the victory choice.
- `RunRecord` gained `heirs` (successors available at the end) and `livedOn`.

## Tests

**Replaced tests.** Each of these asserted that a win ends the run, which the specification removes. Each now asserts that the victory is secured (`s.victory.path`) and that the life goes on:

| Test file | Test | Replaced by |
|---|---|---|
| `core.test.ts` | "legacy is itemized…" (`endRun win` → ended) | win secured, life active, first victory sticks, later death ends it as a win with the same victory Legacy |
| `core.test.ts` | "meta credits a run once…" | records nothing until `finishRun`, then credits the win |
| `alchemy.test.ts` | Philosopher's Stone | victory secured |
| `arena.test.ts` | Grand Champion retire | victory secured |
| `beasts.test.ts` | Primordial bond | victory secured |
| `martial.test.ts` | Sword Saint | victory secured |
| `smithing.test.ts` | Legendary forging | victory secured |
| `lineage.test.ts` | founder lineage (2 tests) | victory secured |
| `noble.test.ts` | coronation | victory secured |

**New tests** in `src/systems/succession/succession.test.ts` (7):
- The victory choice blocks other actions until it is made.
- Continuing past a win and then dying keeps the win and awards Legacy once (`recordRun` twice credits once; the later years count).
- Ending the story at the victory closes the life as a win.
- A secured victory survives save and load.
- Only grown, living apprentices of an ended life can succeed.
- A successor runs the founder's academy in the same world (same institution, calendar and uniques).
- A successor keeps their own name, race, age and skill rank (4, not the mentor's 7), starts at level 1, gets about half the gold and half the relationships, and their Legacy years count only their own life.

**Result:** 519 tests pass; typecheck and build are clean.

## Simulator (16 lives per bot)

| Bot | Wins | Crashes | Lives with an heir available at the end |
|---|---|---|---|
| `sensible_wizard` | 10/16 (same as Phase 10) | 0 | 15/16 |
| `random` | 0 | 0 | 0 |

## Notes for later phases
- A successor's class falls back to the mentor's when the apprentice has no valid class of their own.
- No bot plays a successor life yet. Multi-generation balance belongs in the balancing phase.
