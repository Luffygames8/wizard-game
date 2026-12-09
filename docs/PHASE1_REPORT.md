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

## Not done yet (remaining Phase 1 scope)
- Converting existing actions from `slots` to real minute durations. The mechanism exists, but every action still costs whole blocks.
- Unified item model with instances, a unique-item registry and provenance (§5.4).
- Character model fields: age stage, level, talent, affinities, traits, achievements. Renaming perks to "Gifts" (§5.5).
- Meta-state migration. v2 fixture saves from real play (several classes, mid-delve, enrolled student, guild member).
- Simulator re-baseline: `npx vite-node src/sim/cli.ts -- --all --runs 200` has not been run since these changes. Because the doom clock now starts later and runs slower in dungeons and academies, win and loss rates will shift.
- README still describes the old layout.
