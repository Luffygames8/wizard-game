# Removal pass (save v12): Calamity, doom clock, story pace, stagnation

**Status:** implemented and tested as an isolated pass. Nothing else from the approved direction was started (no Fourth Crown, no
education redesign, no start-age change, no renderer, no map work).

## What was removed
| Area | Removed |
|---|---|
| State | `RunState.calamity` (id, doom, stage, started, triggerAge, pace); flags `doom_max`, `calamity_trigger_age`, `calamity_foreshadowed`; resource `stagnation`; stat `_lastVariety` |
| Core logic | `rollCalamity`, `rollTriggerAge`, `startCalamity`, `updateCalamityStage`, `doomMax`; the `core:calamity` and `core:stagnation` season hooks; the `calamity` loss check; the `doom` effect; the `calamity`, `doom`, `calamityStage` conditions; the `doom:rate` modifier; story pace (`ModeDef.pace`, `accrueStoryPace`, its per-season reset); `stagnationMult` and `novelty()`; the childhood omens hook; the Legacy part `calamity` |
| Systems | Nemesis calamity pacts (tag `calamity_pact`, `pactDoom`, config constants); lineage corruption by the Calamity stage; the betrayal incentive tied to the calamity stage; `smithing:calamity_blades` and the weapon field `ancient.calamity` (8 weapons); the `standing:mobilize_realm` action |
| Schemas | The `Calamity` content type, the `doom` effect op, the `calamity`/`doom`/`calamityStage` condition leaves, the `'calamity'` dungeon-discovery value, the `'calamity'` meta-unlock kind, `stagnation` in `CORE_RESOURCES` |
| Content | About 167 `doom` effects, 8 stagnation effects, the four `calamity` content definitions (stages, doom rates), the `doom:rate` artifact modifier, the artifact stagnation curse |
| UI / sim | The Doom bar, the stagnation bar, the Calamity section of the character sheet, DevShell doom line; the bots' doom weights and doom-based readiness; the simulator's calamity metrics |

## What was kept, and how it changed
- **The four storylines are independent legends, available in every life.** Chain ids, step ids, events, flags and rewards are unchanged
  (`chain_lich`, `chain_void`, `chain_dragon`, `chain_plague`), as are the villain "bargain" choices (which still end in win path `dark_lord`; see open items).
  Files moved from `src/data/calamities/` to `src/data/legends/`.
- **Nothing escalates with time.** Hint events used to unlock by doom stage. They now unlock by how far the player has walked that chain
  (`reached` in `src/data/legends/kit.ts`). Regional events that reacted to the Calamity are now gated by "this legend is not finished"
  (`legendOpen`) or "any legend has been pursued N steps" (`anyLegendReached`). None reads age, year or the calendar.
- **Completing a chain is a legendary accomplishment, not a victory.** Each chain rewards a legendary feat: `legend_hollow_king`,
  `legend_void_rift`, `legend_ember_tyrant`, `legend_the_hush`. They auto-grant from `{chain, step: 'done'}`. `victory()` sets `legend_completed`
  (the blacksmith's legendary-blade win reads it) and no longer queues the epilogue or offers the `stop_calamity` win path.
- **Preserved for old lives:** the `calamity_epilogue` event (an in-flight save may still have it queued), the `stop_calamity` and `dark_lord` win
  paths, the feat `calamity_stopped` (now triggered only by the old `calamity_averted` flag), the feat `last_bastion` (no longer earnable, hidden),
  the achievement `ach_doom_survivor` (re-pointed to "three trials into a legend"), and old `cause: 'calamity'` results.
- **Unchanged on purpose:** `REPEAT_CURVE` and the per-season XP caps; ascension's enemy and Legacy multipliers (only the clock-shrinking part is gone).

## Save migration v11 -> v12
`MIGRATIONS[11]` in `src/core/save.ts`: deletes `calamity`, `res.stagnation`, `stats._lastVariety`, the three calamity flags and `sys.social.pactDoom`;
strips `calamity_pact` tags; sets `legend_completed` when the old `calamity_averted` flag or any finished legend chain is present. **Chains and steps are
untouched**, so an unfinished chain carries on at the same step and a finished one earns its legendary feat on the next check. `LEGEND_CHAINS` is exported
from `save.ts` and used by the sim and the character sheet.

**Cases where direct conversion was impractical (dropped, not converted):**
1. Doom, stage and the started flag: nothing to convert to.
2. A nemesis pact's doom: the tag and counter are dropped.
3. A hint event that used to fire only while "this life's calamity" was active: it is now an ordinary event, so a few may be seen a little earlier or twice.
4. Legendary weapons that moved the doom clock: they keep their lore and powers but no longer touch any clock.
5. A life that was running the Calamity at a high doom stage and had not started a chain: it simply no longer has a clock. The legend is still there to be found.

## Verification
- **Fixtures first:** 20 v11 saves were captured from the pre-removal code (`scripts/capture-v11-fixtures.ts`, commit 17aa66b) covering childhood at 7 and 12, an
  enrolled student, a year-3 student, a graduate, a guild adult, an elder, a live delve, a regional quest, a mid-chain life for each of the four calamities,
  a calamity at stage 2, a pre-trigger life, a victory prompt, a win that ended after living on, a death and a forced calamity ending.
- `npx tsc --noEmit`: clean. `npx vitest run`: **44 files, 625 tests pass.** `npm run build`: succeeds.
- New: `src/core/__tests__/removal.test.ts` (32 tests: no removed concept left in content; every legend can be started in a fresh life; every chain step has a
  reachable event; no legend event gated on age or year; legend feats; every v11 fixture migrates with chains, victories and records intact; the finished-chain
  and old-flag cases; pact stripping) and `fixtures_v11.test.ts` (48 tests: every fixture loads, keeps its contents, and plays on 250 steps).

## Tests replaced (none deleted; each listed)
| Test | Replaced by |
|---|---|
| core: "builds a custom hero..." asserted `calamity.id` | asserts there is no `calamity` state |
| core: "season hooks regenerate, advance doom, and reset caps" | "...regenerate and reset caps" (doom assertion dropped) |
| core: "repeats lose value and raise stagnation; variety lowers it" | "repeats lose value along the repeat curve; there is no stagnation resource" |
| core: "builds decks from location, region, kind and calamity stage" | "...region and kind (and system providers)" |
| core: "runs a chain to completion and averts the calamity" | same chain test, asserting `legend_completed` |
| core: "the calamity completing ends the run" and "averting the calamity stops the clock" | "no world event ends a life" (60 idle seasons; loss checks are the core five) |
| foundations: four story-pace tests (trigger, skipping the academy, slower academy doom, 200-life trigger ages) | "a life has no calamity state, and nothing starts one"; "an academy student and a wanderer of one seed reach the same age" |
| foundations: v2->v3 migration (asserted the doom clock) | v2 save written with a clock: clock dropped, chain survives, mode and calendar set |
| smithing: "calamity-tied weapons move the doom clock" | "weapons once tied to the calamity are plain ancient weapons" |
| smithing: legendary win "when the calamity is averted" | "when a legend is completed" (flag `legend_completed`) |
| social/lineage: "nemeses may pact with the Calamity" | "nemeses send assassins and never pact with a calamity" |
| standing/noble: "mobilizes the realm against the calamity" | "the action is gone" |
| childhood, martial | stagnation assertions replaced by "no stagnation resource"; martial anti-grind sum bound 26 -> 27 (the repeat curve alone, stagnation no longer lowers the multiplier) |
| fixtures.test.ts | glob narrowed to `v2_*.json` so the v11 fixtures are tested by their own file |
| Mechanical | `toBe(11)` -> `SAVE_VERSION` (5 tests); calamity registrations and `calamity.doom = 0` lines removed from shared fixtures |

## Balance (simulator, before vs after)
*Re-run in progress after the bot-policy fix; the table is added in the next commit. First (pre-fix) run: lives now run to old age, `stop_calamity` wins no longer exist, and bots that started all four legends starved their training (a bot-policy artifact, fixed by focusing the bot on one legend at a time).*

## Known follow-ups (not done in this pass)
- **Villain "bargain" endings:** each legend's final choice still ends in win path `dark_lord` (a secured victory). Whether legend bargains should be victories is a design question.
- **Prose:** legend and regional events still mention "the Calamity" in places (about 40 lines inside the four legend files); a text pass belongs with the legend rewrite.
- **`calamity` as an event `kind` label** is kept (an internal category, not a mechanic).
- **Dormant state:** `lastMobilize` (standing) and `ch.omens` (childhood) are no longer written; harmless.
- **`arcane-life-playable.html`** (the Phase 13 single-file build) is a stale snapshot of the old code.
- **Ascension, tuition, calling, start age and everything else in `docs/DIRECTION_PLAN.md`** are untouched.
