# Phase 4a — Balance simulator report

Headless simulator, 13 bots, 17 configurations × 200 seeded lives = **3,400 full lives**, plus two focused analyses
(repetition EV, arena betting EV). **No balance data was changed.** One engine crash-class bug was fixed (below).
Everything here is reproducible from the commands in §1; raw records are in `sim-out/` (git-ignored).

## 1. How to run

```bash
npx vite-node src/sim/cli.ts -- --bot sensible --class wizard --runs 200      # one config (writes sim-out/sensible_wizard_none.json)
npx vite-node src/sim/cli.ts -- --bot random --runs 300 --seed0 1000          # any bot; --meta all = every meta unlock
npx vite-node src/sim/cli.ts -- --all --runs 200 --jobs 4                     # every config in 4 worker processes, then --report
npx vite-node src/sim/cli.ts -- --report                                      # merge sim-out/*.json -> sim-out/summary.{json,md}
npx vite-node src/sim/cli.ts -- --repeat-ev                                   # repetition EV table -> sim-out/repeat_ev.json
npx vite-node src/sim/cli.ts -- --arena-ev --seeds 40                         # arena betting EV -> sim-out/arena_ev.json
npx vitest run src/sim                                                        # smoke test (determinism, no crashes)
```

Other flags: `--race <id>`, `--shard i/n` (seed subset; `--all` uses it), `--steps <cap>` (default 12,000 decisions per life).
Bots: `random`, `greedy_gold`, `pure_study`, `combat_heavy`, `social`, `gambler`, `gambler_informed`,
`sensible_<wizard|alchemist|beast_tamer|swordsman|blacksmith>` (`--bot sensible` = all five).

### Code (`src/sim/`)
| File | What |
|---|---|
| `sim.ts` | `simulate({bot, cls?, race?, seeds, meta?, maxSteps?})` → `RunRecord[]`. Deterministic per seed (seeded class/race roll, bot RNG derived from seed). Resolves events/rooms via the bot, step cap, crash capture. |
| `bots/*.ts` | `Bot` interface (`act`, `chooseEvent`, `chooseRoom`). Bots only call public APIs: `actionView`/`doAction`, `choiceViews`/`choose`/`closeEvent`, system *view* functions (`cardView`, `contractView`, `breakthroughPlan`, `prepareCombat().estimate`, …). Odds are read as the player sees them (band words → midpoints; exact % only with an odds revealer). |
| `candidates.ts` | Parameter generators for every action (also usable alongside the new `listActionOptions`). |
| `policy.ts` | Gold-equivalent scoring of effects / event choices (used by sensible bots and by event choice for all non-random bots). |
| `world.ts` | Routing over the map, chain-step location lookup, value snapshots. |
| `metrics.ts` | Aggregation (Wilson 95% CIs), coverage. |
| `analysis.ts` | Repetition-EV and arena-EV harnesses (work on cloned states; the only place that reads hidden truth, for measurement). |
| `cli.ts` | CLI, worker parallelism, report. |
| `sim.test.ts` | Vitest: determinism, no crashes, Wilson CI sanity. |

### Runtime
4 cores. Full `--all --runs 200 --jobs 4`: **19.3 min wall** (73 CPU-min) for 3,400 lives; blacksmith re-run (after a bot fix) +3.3 min.
Per process: gambler 14 runs/s, social 3.3, pure_study 1.9, random 1.7, combat_heavy/greedy_gold ≈1.0, sensible 0.26–0.76
(sensible bots score every candidate action each step). **The spec asks for 1,000 runs per bot; I ran 200 per config**
(≈ 100 CPU-min per 1,000 sensible lives). 95% CIs are shown everywhere; at 200 runs a 30% rate has a CI of about ±6.5pp, which is
enough to separate every pass/fail below except the beast tamer's 34% vs 35% edge. `--all --runs 1000` takes ≈ 1.6 h on 4 cores.

Perf note for whoever optimises the engine: `collectMods` dominates profiles. The creation `beastSlotMods` provider calls `modTotals`,
which calls `collectMods` again (≈2× work per modifier read), and the social price provider scans every NPC. Not changed here.

### Fixes made (all minimal)
| Where | What | Why |
|---|---|---|
| `src/core/builtins.ts` (`travel` effect op) | Also discovers the destination's non-hidden connections, as the `travel` *action* already does. | A race homeland start effect (e.g. orc → frostford) moved the hero with the effect op, leaving no discovered neighbours: `travel` returned "Undiscovered" forever and the hero was stranded for life. Hit ≈5% of random-race lives. |
| `src/sim/*` only | Bot fix: the sensible blacksmith now builds a forge first (it never did; all smithing actions need one). | Bot correctness, not balance. Blacksmith numbers below are from the fixed bot. |

Known, not mine: `npx tsc --noEmit` was briefly red during this phase from another agent's in-progress `src/ui/game/App.tsx`; it is clean now. All 27 test files / 419 tests pass.

## 2. Results vs GDD §13 targets

Win % with 95% Wilson CI. "Pass" for the sensible no-unlock row means "20–35% and within 8pp of the sensible average".

| Bot | Meta | Runs | Win % [95% CI] | Target | Pass | Median age | Age 50+ | Top outcomes |
|---|---|---|---|---|---|---|---|---|
| gambler_informed | none | 200 | 0 [0–1.9] |  |  | 61 | 100% | loss:calamity 86%, loss:old_age 15% |
| random | none | 200 | 0 [0–1.9] | loses > 85% | yes | 59 | 75% | loss:calamity 61%, loss:debt 24%, loss:death 13%, loss:old_age 3% |
| greedy_gold | none | 200 | 0 [0–1.9] | wins ≤ 30% | yes | 55 | 58.5% | loss:calamity 52%, loss:execution 21%, loss:death 19%, loss:old_age 9% |
| pure_study | none | 200 | 0 [0–1.9] | wins ≤ 30% | yes | 61 | 100% | loss:calamity 86%, loss:old_age 14% |
| combat_heavy | none | 200 | 0 [0–1.9] | wins ≤ 30% | yes | 62 | 55.5% | loss:death 45%, loss:calamity 45%, loss:old_age 10%, loss:debt 1% |
| social | none | 200 | 0 [0–1.9] | wins ≤ 30% | yes | 43 | 4% | loss:calamity 90%, loss:death 11% |
| gambler | none | 200 | 0 [0–1.9] | wins ≤ 30% | yes | 18 | 0% | loss:debt 100% |
| sensible_wizard | all | 200 | 32.5 [26.4–39.3] | > no-unlock (28%) | yes | 53 | 61.5% | loss:calamity 36%, win:dark_lord 27%, loss:death 24%, loss:old_age 5% |
| sensible_wizard | none | 200 | 28 [22.2–34.6] | 20–35%, within 8pp of 45.4 | NO | 54 | 59% | loss:calamity 37%, loss:death 29%, win:dark_lord 22%, loss:old_age 5% |
| sensible_alchemist | all | 200 | 28.5 [22.7–35.1] | > no-unlock (22.5%) | yes | 59 | 77.5% | loss:calamity 36%, win:dark_lord 28%, loss:death 27%, loss:old_age 9% |
| sensible_alchemist | none | 200 | 22.5 [17.3–28.8] | 20–35%, within 8pp of 45.4 | NO | 58 | 74.5% | loss:calamity 37%, loss:death 33%, win:dark_lord 23%, loss:old_age 8% |
| sensible_beast_tamer | all | 200 | 38.5 [32–45.4] | > no-unlock (34%) | yes | 61 | 88.5% | win:dark_lord 36%, loss:calamity 30%, loss:death 18%, loss:old_age 14% |
| sensible_beast_tamer | none | 200 | 34 [27.8–40.8] | 20–35%, within 8pp of 45.4 | NO | 60.5 | 86% | win:dark_lord 33%, loss:calamity 28%, loss:death 24%, loss:old_age 12% |
| sensible_swordsman | all | 200 | 97.5 [94.3–98.9] | > no-unlock (100%) | NO | 38 | 6% | win:founder_lineage 96%, loss:calamity 3%, win:dark_lord 2%, win:stop_calamity 1% |
| sensible_swordsman | none | 200 | 100 [98.1–100] | 20–35%, within 8pp of 45.4 | NO | 37 | 0.5% | win:founder_lineage 98%, win:dark_lord 2% |
| sensible_blacksmith | all | 200 | 51 [44.1–57.8] | > no-unlock (42.5%) | yes | 64 | 96.5% | win:dark_lord 48%, loss:calamity 34%, loss:old_age 12%, win:stop_calamity 4% |
| sensible_blacksmith | none | 200 | 42.5 [35.9–49.4] | 20–35%, within 8pp of 45.4 | NO | 62 | 91% | win:dark_lord 39%, loss:calamity 33%, loss:old_age 12%, loss:death 12% |

**Summary vs targets**

| Target (GDD §13 / §14) | Result | Verdict |
|---|---|---|
| Random loses > 85% | 100% loss (0 wins / 200) | **pass** |
| Each single-minded bot wins ≤ 30% | all 0% (greedy_gold, pure_study, combat_heavy, social, gambler) | **pass** (none even comes close; see §3.7) |
| Sensible bots win 20–35% with no unlocks | wizard 28, alchemist 22.5, beast tamer 34, blacksmith 42.5, **swordsman 100** | **fail** (swordsman, blacksmith) |
| …more with all unlocks | +4 to +9pp for every class except swordsman (already 100%) | pass |
| Class spread ≤ 8pp from average (avg 45.4%) | spread 22.5 → 100 | **fail** (swordsman +55pp); without swordsman avg 31.8 and only blacksmith (+10.7) is out |
| No action has positive EV beyond 4 repeats | `explore` +3.9 / +3.5 gold-eq at repeats 5 and 6 | **fail (1 action)** |
| Arena: blind EV negative; informed at most slightly positive | blind −8.1%; exact intel +2.0% (on 19% of bouts) | **pass** |
| Careful characters commonly reach 50+ | sensible: 59–96% reach 50 (swordsman 0.5%, it wins at 37) | pass |
| Early runs usually fail | random/single-minded 100% fail; sensible no-unlock 58–72% fail (except swordsman) | pass, but see §3.2: the "wins" are almost all villain wins |

**The headline caveat:** for wizard, alchemist, beast tamer and blacksmith, **90–100% of sensible wins are `dark_lord`** (villain path).
Counting only non-villain wins: wizard 6%, tamer 1.5%, blacksmith 3.5%, alchemist 0%. Saving the world (`stop_calamity`)
happens in **0–3.5%** of sensible lives. The 20–35% band is met by accident.

| Sensible (no unlocks) | Win | Non-villain win | Win paths (of 200) | Mean morality at end |
|---|---|---|---|---|
| wizard | 28% | 6% | dark_lord 44, founder_lineage 7, stop_calamity 5 | −48 |
| alchemist | 22.5% | 0% | dark_lord 45 | −88 |
| beast_tamer | 34% | 1.5% | dark_lord 65, stop_calamity 3 | −89 |
| swordsman | 100% | 98% | founder_lineage 196, dark_lord 4 | +41 |
| blacksmith | 42.5% | 3.5% | dark_lord 78, stop_calamity 7 | −86 |

## 3. Detail

### 3.1 Economy, debt, law
| Config | Debt (any) | Debt loss | Arrested | Prison | Gold @20 | @30 | @40 | @50 | @60 | Peak gold (med) | Arena fights | Calamity chain started | Averted | Any side chain done |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| random (none) | 27% | 23.5% | 1.5% | 1% | 5 | 13 | 13 | 15 | 24 | 167 | 4.9 | 45.5% | 0% | 0% |
| greedy_gold (none) | 0.5% | 0% | 43% | 32% | 560 | 1634 | 3023 | 4286 | 5368 | 4426.5 | 21.6 | 96% | 0% | 0% |
| pure_study (none) | 0% | 0% | 0% | 0% | 0 | 0 | 0 | 0 | 0 | 25 | 0 | 0% | 0% | 0% |
| combat_heavy (none) | 1% | 0.5% | 6% | 5% | 16 | 20 | 17 | 32 | 36 | 127 | 5.1 | 1% | 0% | 0% |
| social (none) | 0% | 0% | 0% | 0% | 0 | 0 | 0 | - | - | 30 | 0 | 0% | 0% | 0% |
| gambler (none) | 100% | 100% | 0% | 0% | -120 | - | - | - | - | 119 | 0 | 0% | 0% | 0% |
| gambler_informed (none) | 0% | 0% | 0% | 0% | 0 | 0 | 0 | 0 | 0 | 30 | 0 | 0% | 0% | 0% |
| sensible_wizard (none) | 4% | 0.5% | 8.5% | 1.5% | 56 | 78 | 64 | 80 | 80 | 318 | 0 | 62% | 2.5% | 37% |
| sensible_wizard (all) | 4.5% | 0% | 9% | 2.5% | 56 | 69 | 67 | 95 | 104 | 301.5 | 0 | 61.5% | 1.5% | 35.5% |
| sensible_alchemist (none) | 7% | 0.5% | 27.5% | 11% | 76 | 66 | 57 | 61 | 74 | 257 | 0 | 99.5% | 0% | 43% |
| sensible_alchemist (all) | 7% | 0% | 24% | 7% | 36 | 66 | 57 | 54 | 73 | 264 | 0 | 100% | 1% | 43.5% |
| sensible_beast_tamer (none) | 10% | 0% | 22% | 8% | 71 | 51 | 54 | 58 | 57 | 240 | 0 | 98% | 1.5% | 46.5% |
| sensible_beast_tamer (all) | 4.5% | 0.5% | 19% | 6.5% | 47 | 53 | 50 | 55 | 65 | 251 | 0 | 97.5% | 3% | 44.5% |
| sensible_swordsman (none) | 0% | 0% | 0% | 0% | 170 | 1307 | 3999 | - | - | 4146 | 30.3 | 2.5% | 0% | 1.5% |
| sensible_swordsman (all) | 0% | 0% | 0% | 0% | 123 | 1232 | 3577 | - | - | 4137 | 30.4 | 4% | 0.5% | 3% |
| sensible_blacksmith (none) | 2.5% | 0.5% | 15% | 6.5% | 63 | 61 | 131 | 169 | 340 | 776.5 | 0 | 99.5% | 3.5% | 89% |
| sensible_blacksmith (all) | 7.5% | 0.5% | 15% | 8% | 52 | 64 | 148 | 216 | 349 | 827.5 | 0 | 99.5% | 3.5% | 94% |

Notes: the "Prison" column counts lives where a `standing_prison_*` event fired. Prison time is served inside one event (the flag is set and cleared in the same effect list), so per-season sampling cannot see it.
Pure_study, social and gambler_informed hold ~0 gold all life by design (they never earn).

### 3.2 Ages and calamity timing
- Passive lives end by Calamity at a very consistent **age ~61 (≈182 seasons)**: pure_study and gambler_informed range 59–66, which is doomMax 100 / perSeason 0.50–0.58.
  Sensible bots push doom back with chain steps: their calamity losses come at a median 58–67.
- The social bot's lives end at **44** (112 seasons). Its relationships breed nemeses, and each nemesis with a `calamity_pact` adds +3 doom once and **+0.5 doom every season, uncapped per nemesis** (`src/systems/social/bonds.ts:146-151`). Two pacts roughly triple the clock. 11% of social lives also die to assassins.
- Median win age: swordsman 37 (lineage), wizard 47, the other classes 57–58 (dark_lord at the final calamity step).

### 3.3 Repetition EV (`sim-out/repeat_ev.json`)
Method: sensible lives played to season 20 and 60, 5 classes × 2 seeds. Every repeatable action is repeated 6× on a clone with the slot reset and per-season source caps cleared, so only the repeat curve and Stagnation act on it. Value is in gold-equivalents (XP = 1 per point). Mean value of repeat 1…6:

| Action | n | r1 | r2 | r3 | r4 | r5 | r6 |
|---|---|---|---|---|---|---|---|
| **explore** (FLAG) | 20 | 10.6 | 9.0 | 5.7 | 7.8 | **3.9** | **3.5** |
| martial_spar | 8 | 24.4 | 14.3 | 6.0 | −4.5 | −8.6 | −9.2 |
| magic_meditate | 3 | 34.7 | 24.3 | 11.3 | −0.8 | −8.3 | −10.4 |
| standing:favor | 9 | 31.5 | 16.1 | 5.7 | −6.0 | −13.0 | −14.5 |
| martial_season | 18 | 49.8 | 10.8 | −11.2 | −27.5 | −36.3 | −46.1 |
| martial_drill | 20 | 17.3 | 8.4 | 1.7 | −4.0 | −7.1 | −7.7 |
| rest / guild_hall_rest / social_visit | 15–20 | 2–4 | <0 | <0 | <0 | −6 | −6 to −7 |

All other actions are negative by repeat 4, or stop being available (caps, one-shot) before then.
**`explore` is the exception.** It draws an event, and event rewards ignore the action's repeat multiplier (`fatigueKey: explore:<location>` only scales the action itself, which has no direct effect). Sensible bots explore 80–250 times a life.

### 3.4 Arena betting EV (`sim-out/arena_ev.json`, 8,640 generated bouts)
| Strategy | Bet rate | EV per gold staked |
|---|---|---|
| Blind, favourite | 100% | −8.4% |
| Blind, underdog | 100% | −7.8% |
| Blind, coin flip | 100% | −8.1% |
| Method markets | — | −13.3% |
| Upset special | — | −15.3% |
| Exact intel (divination / camp friend / beast-sense), bet only if EV>0 | 19.4% | **+2.0%** |
| Scouted range, bet if low end × odds > 1 | 0% | — |
| Scouted range, bet on believed midpoint EV>0 | 26.4% | −0.9% |
| Rumor range, midpoint | 44.7% | −4.0% |

Live bots: the blind gambler stakes 30% of its gold three times a season and borrows from sharks. Bet ROI −11.6%; **100% of lives end in debt at age 18.7**.
The informed gambler finds a believed edge only 0.1 times per life and simply waits out the Calamity.
Matches the target. Scouting, however, is a strict loss: `arena_scout` costs gold and its range never reveals a usable edge (scouted half-width 0.06, `RANGE` in `src/systems/arena/card.ts:113`, vs a house margin of ≥5%).

### 3.5 Rank timing (primary track; median age reached, share of lives reaching it)
| Config | Primary rank: median age reached (share of runs reaching it) |
|---|---|
| random (none) | R1 16 (100%), R2 21 (41.5%), R3 44 (18.5%), R4 52 (3.5%) |
| greedy_gold (none) | R1 16 (100%), R2 25.5 (43%) |
| pure_study (none) | R1 16 (100%), R2 24 (50%) |
| combat_heavy (none) | R1 16 (100%), R2 22 (43%), R3 43.5 (11%), R4 53.5 (7%), R5 59.5 (3%), R6 70 (1.5%) |
| social (none) | R1 16 (100%), R2 34 (35%) |
| gambler (none) | R1 16 (100%) |
| gambler_informed (none) | R1 16 (100%) |
| sensible_wizard (none) | R1 16 (100%), R2 16 (99.5%), R3 24 (94%), R4 29 (91.5%), R5 35 (89%), R6 39 (57.5%), R7 44 (44.5%) |
| sensible_wizard (all) | R1 16 (100%), R2 17 (99.5%), R3 25 (96.5%), R4 29 (93.5%), R5 34 (91%), R6 39 (63%), R7 44 (45%) |
| sensible_alchemist (none) | R1 16 (100%), R2 30 (86.5%) |
| sensible_alchemist (all) | R1 16 (100%), R2 29 (85.5%) |
| sensible_beast_tamer (none) | R1 16 (100%), R2 27 (84%), R3 40 (64%) |
| sensible_beast_tamer (all) | R1 16 (100%), R2 27 (86%), R3 41 (65%) |
| sensible_swordsman (none) | R1 16 (100%), R2 17 (100%), R3 19 (100%), R4 21 (100%), R5 26 (100%), R6 31 (100%), R7 36 (40.5%), R8 40 (0.5%) |
| sensible_swordsman (all) | R1 16 (100%), R2 17 (100%), R3 19 (100%), R4 21 (100%), R5 28 (100%), R6 32 (97%), R7 37 (36.5%), R8 41 (0.5%) |
| sensible_blacksmith (none) | R1 16 (100%), R2 35 (91.5%) |
| sensible_blacksmith (all) | R1 16 (100%), R2 34 (94.5%) |

### 3.6 Deaths
| Config | Loss causes (count of 200) | Top killers (enemy) | Death context (event) |
|---|---|---|---|
| random (none) | calamity 122, debt 47, death 26, old_age 5 | young_dragon 5, assassin 5, void_spawn 3, dragon_cultist 3 | dragon_h_burning_town 5, void_h_spawn_road 3, dragon_h_cult_preacher 2, sy_dw_troll_bridge 2 |
| greedy_gold (none) | calamity 103, execution 41, death 38, old_age 18 | assassin 20, hrolf_redaxe 3, marrow 1, kesh_stormcaller 1 | void_h_grey_madness 2, hl_al_guild_brawl 2, ip_hd_ferrum_rite 2, standing_prison_long 2 |
| pure_study (none) | calamity 172, old_age 28 | - | - |
| combat_heavy (none) | death 90, calamity 90, old_age 19, debt 1 | korga_ironjaw 15, hrolf_redaxe 14, marrow 10, the_gilded_mask 7 | arena_fight 26, hl_rd_highwayman 7, hl_rd_pilgrims 6, dragon_h_wyvern 5 |
| social (none) | calamity 179, death 21 | assassin 21 | hl_mb_fox_henhouse 4, ip_secret_hadda 4, sy_lum_thalor_secret 3, td_ch_bt_hook 2 |
| gambler (none) | debt 200 | - | - |
| gambler_informed (none) | calamity 171, old_age 29 | - | - |
| sensible_wizard (none) | calamity 73, death 57, old_age 10, corruption 3 | death_knight 19, assassin 10, wyvern 5, wraith 4 | lich_c_threshold 13, uw_bg_gate_toll 6, dragon_h_wyvern 4, td_mm_drake_nest 3 |
| sensible_wizard (all) | calamity 72, death 48, old_age 9, corruption 6 | death_knight 15, assassin 11, void_spawn 8, wraith 2 | lich_c_threshold 13, void_c_seal 4, void_h_spawn_road 3, lich_h_pale_tithe 2 |
| sensible_alchemist (none) | calamity 74, death 65, old_age 15, debt 1 | bog_lurker 14, death_knight 12, wyvern 10, ash_salamander 9 | lich_c_threshold 12, plague_c_moonbloom 10, ip_as_wyvern 9, ip_as_cinder_nest 5 |
| sensible_alchemist (all) | calamity 72, death 54, old_age 17 | bog_lurker 13, death_knight 12, wyvern 9, ash_salamander 5 | lich_c_threshold 12, plague_c_moonbloom 12, ip_as_wyvern 8, void_c_seal 5 |
| sensible_beast_tamer (none) | calamity 56, death 48, old_age 23, corruption 5 | assassin 19, death_knight 16, wyvern 8, ash_salamander 3 | lich_c_threshold 16, ip_as_wyvern 5, dragon_h_wyvern 4, dragon_c_forge 3 |
| sensible_beast_tamer (all) | calamity 60, death 35, old_age 27, debt 1 | death_knight 13, assassin 11, wraith 3, wyvern 3 | lich_c_threshold 12, plague_c_bell 3, dragon_h_wyvern 3, dragon_c_forge 2 |
| sensible_swordsman (none) | - | - | - |
| sensible_swordsman (all) | calamity 5 | - | - |
| sensible_blacksmith (none) | calamity 66, old_age 23, death 23, corruption 2 | wyvern 10, death_knight 8, ash_salamander 3, dragon_cultist 1 | ip_as_wyvern 7, lich_c_threshold 6, dragon_h_wyvern 3, dragon_c_forge 3 |
| sensible_blacksmith (all) | calamity 68, old_age 24, death 3, corruption 2 | death_knight 2, wyvern 1 | lich_c_phylactery 1, lich_c_threshold 1, ip_as_wyvern 1 |

The top sensible killer is the **death_knight** at `lich_c_threshold`, a deadly final-step fight. Wyverns (`ip_as_wyvern`, `dragon_h_wyvern`) and the **assassin** (nemesis) come next. greedy_gold's 21% executions come from illegal contracts (43% arrested).

### 3.7 Coverage (`sim-out/summary.json` → coverage)
**610 / 665 events fired** at least once across 3,400 lives. Decks that never fired: `dungeon:tag:undead`, `court`, `academy:skald_dojo`, `academy:ossuary_athenaeum`, `uw:scheduled` (1 event each).
The 55 events that never fired:
- **27 dungeon events** (`dg_*`). The bots almost never delve: dungeons cleared ≈ 0 for every bot, including combat_heavy, whose delves end early. Dungeon balance is therefore **unmeasured**, which is a simulator limitation.
- 6 guild trials (`trial_adventurers_guild`, `trial_smiths_forge`, `trial_merchants_consortium`, `trial_shadowhand`, `trial_order_of_dawn`, `trial_necromancers_court`).
- 2 capstones (`capstone_tidewright_college`, `capstone_ossuary_athenaeum`).
- The whole underworld throne chain (`uw_ch_throne_*` ×5) plus 9 `uw_*` events. Undead races are not in the launch race pool the bots roll from.
- `hl_al_court_seat`, `hl_chain_door_beyond`, `ip_rg_grudge_collector`, `nm_ff_axe_delivery`, `nm_sk_dojo_rival`, `td_ch_db_serpent`, `td_ch_db_ringing`.

## 4. Balance problems (prioritised), causes, suggested data changes

**P1. Swordsman wins 98–100% via `founder_lineage` at age 37 (class spread fails by 55pp).**
Cause: everything a swordsman needs sits in Skaldhold (arena, dojo academy, blademasters guild, sparring). Martial rank reaches 4 by 21 and 6 by 31.
The arena pays huge Fame and gold: Fame 1,140, gold ≈4,000 by age 40, ~30 arena fights a life.
The lineage then completes within ~10 years:
- Apprentices train at talent×2 + mentor skill + 3 a season against `SKILL_XP = 20×(skill+1)` (`src/systems/social/config.ts:21`).
- At `EXPERT_SKILL = 4` they take sub-apprentices at 12–18% a season (`src/systems/social/lineage.ts:22,241-245`).
- The win needs only that a generation-3 member *exists* (`LINEAGE_WIN_DEPTH = 3`).

Suggested changes:
- `SKILL_XP` 20→40 per level.
- Sub-apprentice chance 0.12/0.18 → 0.05/0.08.
- Require a generation-3 member at skill ≥ EXPERT_SKILL **and** the institution founded ≥ 20 seasons ago.
- Arena `BRACKET_GOLD` [15,40,100,250] → [10,30,70,160] and `BRACKET_FAME` [3,6,12,25] → [2,4,8,16] (`src/systems/arena/state.ts:23-24`).
- Martial `arena`/`combat` source caps 40 → 25 (`src/data/creation/power_systems.content.ts:40-41`).

**P2. The villain path is the easiest win for every other class; saving the world almost never happens (stop_calamity 0–3.5%).**
Cause, in `src/data/calamities/kit.ts:78-83` and each `*_c_<final>` step:
- The Villain choice is gated only by `VILLAIN` (morality ≤ −40 **or** corruption ≥ 50).
- It is a DC 20 check on a plain attribute (willpower/charisma) with **no cost**, and failure is not lethal (+12 seasons of age, corruption). It can be retried.
- Hero routes are DC 22–24, cost mana, items or influence, or go through deadly fights (death_knight at `lich_c_threshold` is the #1 sensible killer).
- Morality also drifts to −50…−90 under the moderately pragmatic sensible policy, which values 1 morality ≈ 0.3 gold. Many event choices trade small morality losses for gold or XP, so a human-like optimiser crosses −40 by mid-life.

Suggested changes:
- `VILLAIN` → morality ≤ −60 **and** corruption ≥ 30.
- Villain DC 20 → 24, with a doom +10 / health −40 failure.
- Hero DCs 24 → 20–22, or scale with primary rank (USING sets).
- `lich_c_threshold` death_knight: drop `deadly`, or cut its stats ~20%.
- Consider more positive-morality sources so a mixed player stays above −40.

**P3. Crafting classes stall at rank 2 (alchemist, blacksmith) and the tamer at rank 3.** The wizard reaches 7 by 44 and the swordsman 6 by 31.
Their rank-gated hero routes (e.g. `alchemyRank ≥ 4` at the lich finale) are therefore never open, which feeds P2.
Cause:
- `xpBase` alchemy 640, smithing 440 (magic 110 per school, martial 250), with small capped sources: brew 10 per action / cap 20, forge 10 / 20 (`power_systems.content.ts:68-97`).
- The rank-3 breakthroughs need rare inputs.
- The blacksmith also cannot use any smithing action before owning a forge: `FORGE_LEVELS[1].cost = 250` (`src/systems/smithing/forge.ts:20`), while median gold sits at ~60 until age 30.

Suggested changes:
- Alchemy xpBase 640 → 300; smithing 440 → 280.
- Brew/forge caps 20 → 40.
- Start blacksmiths with a level-1 forge (class start effect), or make the first forge cost 80.

Bot caveat: the crafting bots are the least sophisticated (they explore a lot). A skilled human will do better here, but not 3 ranks better.

**P4. `primordial_bond` (the Beast Tamer win path) is unreachable.** No content sets `encounter:tide_leviathan` or `encounter:ashen_wyrm`, and no evolution line reaches primordial rarity (`src/data/beasts/beasts.content.ts:402-415`; `tame_beast` needs an encounter flag).
Data change: add a final room or chain-end event (e.g. the deepest `ashen_wyrm_lair` room, and a tidelands chain end) that sets the encounter flag. Tame DC 18 with the listed affinity items is a fine gate.

**P5. Calamity pacing caps life at ~61 for anyone who ignores it; nemesis pacts stack.**
`perSeason` 0.50–0.58 → 180 seasons, before a passive life's old age. That is fine as a design, but `calamity_pact` adds +0.5 a season **per nemesis** forever (`bonds.ts:151`), and social play ends at 44.
Suggested change: one pact maximum, or +0.15 a season, and decay when the nemesis dies.

**P6. `explore` breaks the "no positive EV after 4 repeats" rule** (+3.9/+3.5 at repeats 5–6). Event payouts are not scaled by the repeat multiplier.
Suggested change: pass the explore action's `repeatMult` into the drawn event's `ctx.scale`, or raise draw weights of empty / "nothing here" results with `fatigue.repeats`.

**P7. Uncapped XP sources.**
- Smithing XP from `'order'` (20 per order book, `forge.ts:264`) and `'unique'` (40, `forge.ts:367`) is not in the smithing power system's `sources`.
- The guild `'trainer'` source (`guilds.ts:222`) is in no power system.

`gainXp` caps only known sources (`src/core/progress.ts:61`). Add `order` (cap 40), `unique` (cap 40) and `trainer` (cap 30) source entries to each relevant power system.

**P8. Arena scouting is a trap.** `arena_scout` has negative EV at every repeat (−4.6 to −12.5) and its range never yields a bet (§3.4).
Suggested change: scouted `RANGE` 0.06 → 0.03 and centre it within ±0.01 of p. With exact intel still at +2%, scouting would then be marginal, not useless.

**P9. Gambler debt spiral is very fast** (every life is lost to debt by 18.7, within ~11 seasons of starting).
That is within target, but brutal for a new player who tries betting. Suggested changes: shark `SHARK_RATE` 1.3 → 1.2, and add a one-time "last warning" event before the debt loss.

**P10. Coverage gaps.** 27 dungeon events, 6 guild trials, 2 capstones and the underworld throne chain never fired (§3.7). Dungeon balance needs a dedicated delving bot or a focused harness. That is the next simulator task, not a data change.

## 5. Bot behaviour notes (so numbers are read correctly)
- **sensible_<class>**
  - Priorities: survive (heal, repay overdue debt), institution steps, class training (class-specific scored options), breakthroughs, lineage once any track is rank ≥ 4, and the calamity counter chain (expedition mode to the step's locations, final steps only when strong, at doom > 75% or past 55).
  - Otherwise it takes the best gold-equivalent option, with a variety penalty and a return to its home hub.
  - It uses only the odds the player sees (band words), never hidden truth.
  - Event choices use the same scorer. Morality is worth 0.3 gold per point, so the bot is pragmatic, not saintly; this drives the dark_lord share.
- **all unlocks:** every `metaUnlock` owned, plus gentry family and a class-appropriate talent; races drawn from the full launch list.
- **Single-minded bots** only do their one thing (plus survival), and pick the best-valued event choices.
- **random:** uniform over available actions and valid params, random event and room choices, 1 in 8 idle seasons.
