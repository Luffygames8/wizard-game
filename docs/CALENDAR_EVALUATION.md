# Calendar redesign: evaluation and sequencing recommendation

Status: **evaluation only; nothing here is implemented or authorised.** Produced by a read-only game-architect consult (Opus) on `claude/spatial-prototype`, reviewed by the main session. The owner asked whether the calendar redesign should precede the full contextual-interaction work.

## 1. Where time stands today (verified in code)
- `SLOT_MINUTES` = 32 400 minutes = **22.5 days** (`SLOTS_PER_SEASON` 4, 90 days per season). `QUICK_ACTION_MINUTES` = 15 (the default for `slots <= 0`).
- Saved: `clock {turn, slot, startYear, minute}`. `totalMinutes`, `calendar()` (day, week, month, hour, minute) and `formatTime` are all derived, so a minute-level calendar **already exists**.
- Time moves only inside `doAction` (after `run()`), plus `spendTime` and `endSeason`. Walking, menus and conversation cost nothing; nothing passes in real time, so standing still never ages anyone.
- A block boundary triggers nothing. A **season** boundary runs `seasonTick` (aging, upkeep, income, tuition, NPC aging, scheduled events, about 45 hooks): all season-based and can stay so.
- What really depends on the block index `clock.slot`: `timeOfDay()` (the 36 `time` conditions and beast eggs; a **latent bug**: "night" means the last 22.5 days of a season, not the clock's hour), two season-start-only actions (martial, beasts), the unique-find seed, simulator bots (about 8 files), UI slot text, and about 15 tests that set `slot` directly.
- **Hour drift:** a whole-block action moves the clock 22 days **and 12 hours**, so menu-only play only ever sits near 00:xx or 12:xx.
- Already real-time: travel, beast flight, book study, study spans, lore combinations, `spatial_wait`. Still in blocks: `rest`, `guild_hall_rest`, and `course.slots`, `contract.slots`, `recipe.slots`, plus about 110 actions that inherit the default.

## 2. Recommended target model
Canonical minutes; `turn` stays the season index (about 40 places key on it). Season-level progression (aging, upkeep, income, academic years, XP caps) stays season-based and runs on time spent, never wall-clock time. Daily and hourly things stay **pure functions of `calendar()`** (as NPC schedules already are): no daily hook registry yet. Durations get one vocabulary (`Duration = {minutes|hours|days|weeks|seasons}`); content gets an optional `duration` beside `slots`; code actions use `minutes`. **Any duration of a day or more ends at the next 06:00** (removes hour drift; "you finish on day 41 at dawn"). Long activities stay one atomic jump (resolve, then time passes, season hooks fire inside it); a **commitment** ("study for a month") is a repeat of a day- or week-sized unit through the existing `runPlannedBlock`, which already stops on an event, refusal, mode change or death. No day-by-day stepping of long actions.

## 3. Risks
- **Balance is the real risk.** Time budget today is about four whole-block actions per season against per-season income, upkeep and XP caps. A cheap night's sleep that restores what a block rest does makes stamina and health meaningless; scaled honestly it restores about 1.3 percent, which feels pointless. Resources need a **daily recovery model** (owner decision). Shorter long actions mean more per season, so gold and renown income need retuning.
- Simulator parity: bots reason in blocks. Every phase must leave long durations unchanged or re-baseline (`sensible_wizard --meta all --runs 12` across professions, before and after).
- Saves: phases A and B need **no save change** (any lock state lazily under `s.sys.<name>`, covered by the CLAUDE.md exception). Phase C changes the meaning of `clock` and needs **SAVE_VERSION 13** with a lossless migration (`minute = slot*32400 + minute`), type updates and load tests on v2 and v11 fixtures.
- Determinism: no new RNG for sleeping or waiting; keep the unique-find seed stable or document a one-off change.

## 4. Phases (each leaves the game playable and the simulator in parity)
- **A. Vocabulary and short durations (no save change, sim parity holds).** `Duration`/`durationMinutes`/`minutesUntilHour` in `clock.ts`; a new `sleep` action (offered by a bed/inn facility; hidden from menu and bots like `spatial_wait`): until the next 06:00, at least 6 hours, restoring stamina substantially and a little health and sanity, once per calendar day; the inn bed maps to `sleep`, a bench to `spatial_wait`; `rest` stays as is for menu/bot users, relabelled "Recuperate (about three weeks)".
- **B. Real time of day (no save change, small sim delta).** Day-plus durations end at 06:00; `timeOfDay()` becomes hour-based and the 36 `time` conditions are reviewed; slot-0 gates become "at least N days left in the season"; bots and UI use minutes left in the season; re-baseline.
- **C. Storage and authoring (save v13).** One `clock.minute` into the season, `slot` removed, migration; `duration` replaces `slots` in schemas and content; delete `spendTime(slots)`.
- **D. Rebalance with commitments.** Durations in days and weeks for courses, training, crafting and research; daily recovery model; bots plan by commitment; retune income, upkeep and caps. Completes the "22.5-day blocks are retired" decision in DIRECTION_PLAN section 17.

## 5. Recommendation (main session)
Your instinct is right that we should not hand-adapt many activities to blocks. The consult shows the reordering can be much smaller than a full redesign: **time is already minutes underneath**, so contextual interfaces that call engine actions by id and show the engine's own `minutes` through `formatDuration` are written once and need no change when durations change later. Concretely:
1. **Authorise Phase A now**, as the first slice of the calendar work: it makes an inn night take hours, gives the world its in-world ways to pass time (a bed, a bench: real facilities, no artificial notice boards), touches no long action, needs no save bump and keeps the simulator identical.
2. **Then Step 3 for the time-independent interfaces:** dialogue box and merchant screen (no time cost), plus bed and bench using Phase A. Never print slot wording in any new screen.
3. **Then Bag (Step 4) and Character dossier with equipment preview (Step 5):** independent of time.
4. **Run Phases B to D as their own approved project before building the activity interfaces whose durations they decide** (teachers and study, training grounds, forges and workshops, libraries, research, assignments). Those screens are the ones that would otherwise be written twice. Phase B can run any time after A; C is a save-version change and D is the real design work, each with its own owner review.
5. Records and the activity log (Step 6) should store absolute minutes (`totalMinutes`) plus the turn, never slot, so they stay independent.

## 6. Decisions needed from the owner
1. Authorise **Phase A** (calendar work is currently listed as not authorised).
2. What should a night's sleep restore? (Recommended: most stamina and a little health and sanity, accepting a simulator re-baseline in D.)
3. Does the inn charge for a room? (Today no rest costs gold; a price is new economy.)
4. Do long durations shrink in phase D (more actions per season, needs retuning), or stay chunky "commitments"?
5. May a commitment be interrupted mid-span? (Recommended: only between day- or week-sized units.)
6. Do the `time` conditions (dawn/day/dusk/night) become real hours in phase B? (Affects 36 content gates and beast eggs; fixes a latent bug.)


## 7. Owner direction after Phase A (for Phases B to D)
- **Ordinary transactions take no game time.** Buying and selling at a merchant currently costs 30 minutes per transaction (`merchant_buy`, `sell_to_merchant`, `sell_item`: `minutes: 30`). For the finished spatial RPG an ordinary purchase or sale should consume none. Substantial commercial activity (commissioning equipment, negotiating an agreement, running a business) keeps appropriate durations. Not changed now: no unrelated economic rewrite. When the duration vocabulary is applied to the trade system, set ordinary deals to zero and keep the long ones. The merchant panel already states "each deal takes about half an hour"; that line goes when the duration does.
- **Daytime sleeping and naps** should be evaluated in the recovery redesign, not now (see `docs/SLEEP_AND_RECOVERY.md`). The common-room floor recovery (now 50 percent of a bed) is a balancing parameter, not a rule.
- **Using an item** and **reading a tome** also take engine-defined time (15 minutes, and days respectively); the Bag shows these as they are and asks before anything of an hour or more.
