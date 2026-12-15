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
12 lives per bot, meta unlocks on, same seeds, `sensible_*` bots plus `pure_study`. "Before" is the v11 code (commit 17aa66b); "after" is this pass. No crashes in 144 lives either way.

| Bot | Wins before → after | Median end age | Median age at rank 3 | Lives finishing a legend | Median peak gold |
|---|---|---|---|---|---|
| Wizard | 4 → 5 | 55 → 64 | 26 → 24 | 4 → 4 | 342 → 470 |
| Alchemist | 8 → 4 | 52 → 71 | 23 → 23 | 6 → 3 | 300 → 449 |
| Beast tamer | 8 → 8 | 36 → 60 | 22 → 22 | 7 → 5 | 240 → 624 |
| Swordsman | 10 → 10 | 58 → 53 | 19 → 19 | 1 → 5 | 3041 → 1106 |
| Blacksmith | 12 → 4 | 54 → 68 | 37 → 37 | 12 → 5 | 875 → 2115 |
| pure_study | 0 → 0 | 65 → 94 | 24 → 23 | 0 → 0 | 178 → 178 |

What the numbers say:
- **Progression is unchanged where it matters.** The age at which each bot reaches rank 3 is the same, within two years, so removing stagnation did not speed up training (the repeat curve and XP caps still bound it).
- **Lives are longer** (the doom clock used to end 9 of 12 `pure_study` lives and 4 of 12 wizard lives). Old age and ordinary death are now the endings.
- **Wins fell for the alchemist and blacksmith.** Their old wins were mostly `stop_calamity` (6 and 12 of 12). That victory no longer exists. The replacement wins are `founder_lineage`, and `dark_lord` for some wizards and beast tamers.
- **Legend completion** is 3 to 5 lives out of 12 per bot, against 1 to 12 before. A scripted completion test finished 23 of 24 legend runs. A legend takes about twice as many explores to finish as before, because every event pool now also holds the other legends' hint events (the chance of the next step firing fell from about 9% to about 6% per draw).
- **`dark_lord` wins and corruption deaths rose** (wizard 3, beast tamer 4 wins; beast tamer 3 and blacksmith 3 corruption deaths). Each of the four legends offers the villain bargain, and the bots take it. This is the first of the owner questions below.
- **Median gold rose** for most bots because lives last longer. The swordsman's fell (3041 → 1106), because its old gold came from the few lives that ran long under the calamity.
- **Bug found and fixed along the way:** a simulator helper treated the new "reached this far" hint conditions as step requirements, so bots walked to the wrong towns and finished nothing. That was a tooling error, not a content error; the fix and a stricter reachability test are in.

## Known follow-ups (not done in this pass)
- **Owner decisions (recorded):** legends and bargains are not to be victories; the blacksmith's legendary forging is kept and reclassified; accomplishments are non-exclusive; legend deeds are personal and the finished legend persists in the world for a successor. The change list for the future redesign is in `docs/DIRECTION_PLAN.md` section 16. Until then the code still treats `dark_lord` and `legendary_forging` as win paths.
- **Legend pacing:** with four legends sharing every event pool, steps fire about a third less often. If that feels slow in play, weight legend step events up or the hint events down.
- **Older rounding leak:** `capped()` caps fractional XP and `gainXp` rounds afterwards, so a season cap can be exceeded by up to 2. Stagnation used to hide it. Left for the progression redesign.
- **Prose:** legend and regional events still mention "the Calamity" in places (about 40 lines inside the four legend files); a text pass belongs with the legend rewrite.
- **`calamity` as an event `kind` label** is kept (an internal category, not a mechanic).
- **Dormant state:** `lastMobilize` (standing) and `ch.omens` (childhood) are no longer written; harmless.
- **`arcane-life-playable.html`** (the Phase 13 single-file build) is a stale snapshot of the old code.
- **Ascension, tuition, calling, start age and everything else in `docs/DIRECTION_PLAN.md`** are untouched.
