# P1 opening foundation: proposed acceptance criteria and regression fixture specification

**Status: PROPOSAL for owner review. Nothing here is implemented, authorised or canon.** Written under the P0A technical preparation (CLAUDE.md working rule 1: acceptance criteria before code). It specifies *what must be true* when P1 is later built; it does not authorise P1. Items marked **[DECISION]** are open owner questions and are not assumed. Labels follow the Phase XIII package: *Observed* = read in the code at head `9ce11aa` (plus the P0A fixtures commit), *Proposal* = my recommendation.

P1 in one sentence (Proposal): a new life can start at **age ten on the final evening of the calendar year**, a cohort awakening happens **exactly once per eligible person** at the year boundary, and a ten-year-old can move, rest, shop and attend a free lesson without any single action skipping a season. P1 contains no school, no investigation, no new map and no combat.

## 0. Ground truth that shapes the criteria (Observed)

| Fact | Where |
|---|---|
| A life can already be created at age 10: `newRun({ startAge: 10 })` gives `ageSeasons` 40, childhood mode, a generated parent (`npc_1`), and the clock at **spring day 1, 00:00**, 359 days before the year ends. | `run.ts:45,102,170`; verified by script |
| `birth()` draws the parent's age as `rint(18, 40)` regardless of the child's age, so a ten-year-old can get an 18-year-old parent (a parent who was 8 at the birth). | `childhood/index.ts:84` |
| `birth()` also moves the family's gold into an inheritance handed over at 16. | `:85` |
| Every childhood action from age 7 lasts a whole **season** (90 days); infants 4 seasons, early childhood 2. | `childhood/index.ts:41-43,106` |
| Childhood mode refuses everything except childhood and (from 10) academy actions, `end_season`, items and stat allocation, plus any action with the flag `child_exception:<actionId>`. | `childhood/index.ts:115` |
| `inChildhood` is "has no class"; `come_of_age` requires 16 and chooses the class. | `childhood/index.ts:36,186` |
| The clock has real hours and minutes; the four "slots" (dawn/day/dusk/night) are 22.5-day planning blocks, so **"night" in `timeOfDay` is not a night**. Real night comes from `calendar(s).hour`. | `clock.ts:25,44` |
| `seasonTick` runs at 00:00 on day 1 of each season, increments `turn` and `hero.ageSeasons`, and runs season hooks **once per boundary crossed**, also when time skips several seasons. | `clock.ts:84-111` |
| Placing a life on the final evening needs **no schema change**: `clock = { turn: 3, slot: 3, minute: SLOT_MINUTES - DAY + 18*HOUR }` reads *winter 1300, day 90, 18:00*; advancing 6 hours reads *spring 1301 day 1 00:00*, `turn` 4, `ageSeasons` 41. | verified by script (P0A) |
| Talent is rolled at birth into `hero.char.talent` (indices 0-6 per discipline) and revealed by `talentKnown`; `revealTalent` already exists. The awakening reveals, it never rerolls. | `character.ts`, `childhood/index.ts:61-70` |
| NPCs have a `birthTurn` (world turn, negative before the run) and `setNpcAge`. | `state.ts:20` |
| `COMING_OF_AGE = 16`, `START_AGE_YEARS = 16`; succession accepts apprentices aged `COMING_OF_AGE` or more. A second adult-at-16 rule exists in `social/npcs.ts:91`. | `run.ts:21`, `succession/index.ts:32` |
| `doAction` runs the action (travel sets `s.location = dest`) **before** advancing time, so a hook that fires during the advance sees the destination, not the road. | `actions.ts:92-96`, `builtins.ts:279` |
| Any new draw on the run's main RNG at run start shifts every seeded test and fixture. Derived streams (`fork`, `withDerivedRng`) do not. | `rng` / CLAUDE.md |
| Every existing fixture is a deterministic function of its seed except the random `runId`. | P0A |

## 1. Definitions and constants (Proposal)

- `AWAKENING_AGE = 10` (years, a *cohort* concept, see below). `ADULT_AGE = 16` (today's `COMING_OF_AGE`; unchanged). `SUCCESSION_MIN_AGE` = today's value (16) as a **separate named constant**, to be decided independently **[DECISION]** because a planned handoff at ten is part of the package design. **None is derived from another.**
- **Cohort year** `C` is the calendar year in which a person *completes their tenth year*, i.e. the person was born in year `C - 10`. Everyone in cohort `C` awakens on the last night of year `C`.
- Cohort membership is by **birth year**, not by `ageYears`. Reason: the engine ages everyone by one season at each season tick, so on the final evening of year `C` the cohort has `ageSeasons` between 40 and 43 (age 10) and after the midnight tick between 41 and 44, i.e. a child born in the last season of the cohort year reads age 11 at dawn. *No code may treat "age 11 at dawn" as the awakening condition.*
- **Awakening event id** (one per person, ever): `aw:<runSeed>:<cohortYear>:<personId>`. The cohort resolution id is `awc:<runSeed>:<cohortYear>`.
- "Final evening": the ceremony window is by clock hour on the last day of the last season: proposed **18:00 to 23:59** on winter day 90 **[DECISION: exact hours]**. Resolution happens at the year boundary whether or not the window was attended.

## 2. Acceptance criteria

Each criterion states what the owner can check, the edge cases, and the test that proves it (T-numbers refer to section 3). All criteria also assume: `npm run typecheck`, the full test suite, the 18 P0A v12 fixtures and the v11/v2 fixtures keep passing; no `SAVE_VERSION` bump.

### A. Starting age ten
- **A1** A new opening life has `ageYears == 10`, `ageSeasons` in 40..43 (Proposal: derived from the person's birth season, default 40), `gameMode` is the world/youth mode chosen by P1 (not stuck in the season-long childhood loop), and no class.
- **A2** Creation gives one guardian and a believable generated background (D12): no earned achievements, no money beyond what the household provides.
- **A3** The existing entries are untouched: the Create screen and "Explore Millbrook" (age 16 wizard) behave exactly as at head; the opening is reachable only behind a test entry (`?opening=1`) until accepted.
- **A4** Edge: a Custom/Random opening still starts at ten; a saved opening life reloads at the same moment.

### B. Final evening of the calendar year
- **B1** The opening life starts at *winter, day 90, 18:00* of its starting year, with `turn` 3 and the clock formula in section 0, and **no elapsed actions are preloaded** (no 359-day replay; `log` and `stats` empty).
- **B2** `calendar(s)` reports season winter, day 90, hour 18, and the first dawn after sleeping reads spring day 1.
- **B3** Edge: the year number is a parameter (any start year); the placement works for `startYear` values other than 1300.

### C. Awakening exactly once per eligible person
- **C1** Every person in cohort `C` (the hero and each cohort NPC) has exactly one awakening record `{ eventId, atMinute, place, witnesses, ceremony, measured }` after the boundary, and never a second.
- **C2** Eligibility is by birth year; a person born one year earlier or later is not in the cohort. A person already awakened (any save, any reload) is never processed again.
- **C3** Resolution reveals `hero.char.talent` (via the existing `talentKnown`/`revealTalent`); the stored talent indices are **identical** before and after. Power at birth stays fixed.
- **C4** Edge: a cohort of one (the hero only), a cohort with absent NPCs, and an NPC who died or left before the night are handled (no record for the dead; recorded as `absent` for the departed) **[DECISION: which]**.

### D. Awakening when the ceremony is missed
- **D1** Missing the plaza (staying home, being on the road, sleeping) still awakens the hero exactly once, with `ceremony: 'missed'`, household witnesses only, and the same revealed talent as an attended night.
- **D2** The attended and the missed outcomes differ only in witnesses, prestige/opportunity records and the stored `ceremony` flag, never in power.
- **D3** Edge: leaving the plaza at 23:59, entering at 23:58 and being inside a building count as "attended" only if the place at the moment of resolution is the ceremony place (rule written down in the fixture).

### E. Awakening during travel, sleep and midnight transitions
- **E1** Starting a journey at 23:00 that crosses midnight resolves the awakening once, with `place` recorded as *on the road from X* (not the destination).
- **E2** Sleeping through midnight resolves it once; waking at dawn shows the result.
- **E3** `advanceMinutes` across several years (a long skip) processes **each eligible cohort once** and the hero once; cohorts from skipped years are processed in calendar order.
- **E4** Waiting ("bench waiting"), travel, sleep and a time skip of exactly 1 minute across 00:00 all give the same single record.
- **E5** Edge: saving at 23:59 and reloading, then crossing midnight, gives the byte-identical result to crossing without reloading.

### F. Correct parent and household ages
- **F1** (Proposal) A guardian is at least **16 years older than the hero** and not beyond the species' reasonable age; no guardian can be younger than the hero's age plus 16.
- **F2** For a life created at ten, all household NPCs (guardian, siblings) get ages consistent with the hero's (siblings may be younger or older, never "born before their parent was 16").
- **F3** The existing birth start (age 0) keeps its current parent rule unless it breaks F1; if it does, that is reported, not silently changed.
- **F4** The inheritance rule for an opening life is explicit **[DECISION]**: the household's money is either set aside (today) or the hero has a small allowance; either way no hero starts rich.

### G. Separation of awakening, adulthood and succession ages
- **G1** Three named constants exist and none is computed from another (section 1).
- **G2** Changing `AWAKENING_AGE` does not change `come_of_age` or who can be a successor, and vice versa (tests flip each in turn).
- **G3** `social/npcs.ts` `young` (adult at 16) and academy age limits keep their present behaviour unless the owner changes them.

### H. Deterministic generation without disturbing unrelated RNG
- **H1** The cohort, the household and the awakening draw **only from derived streams** (`fork`/`withDerivedRng` keyed by `awc:`/`aw:` ids). Creating an opening life does not change the main RNG state compared with creating the same life without the awakening system installed.
- **H2** Every existing seeded test and fixture that does not use the opening produces identical results (the whole suite and the 18+ fixtures unchanged).
- **H3** Opening a map, changing appearance or the camera, or reloading never changes a roll (renderer state has no influence).
- **H4** Same seed, same choices give the same cohort and the same awakening result on two machines (test compares serialised output).

### I. Existing save compatibility
- **I1** All v2, v11 and v12 fixtures load and round-trip unchanged apart from at most one new lazily created `s.sys.awakening` key (the documented additive exception).
- **I2** An old character with no awakening record gets a documented `legacy` status and receives **no gifts** (adults), or becomes eligible at the year end of their tenth year (children under ten), or is offered the ceremony (a pre-ten child) **[DECISION: for ages 10-15 already past a year end]**.
- **I3** No `SAVE_VERSION` bump unless a field outside `s.sys.awakening` is touched; if a bump is needed it is raised as a separate owner decision. Which change takes v13 is **[DECISION]**: DIRECTION_PLAN currently earmarks v13 for education, and the package's identity split would also need a version.
- **I4** Edge: the new key is inert when absent; `deserialize` does not validate `sys`, and a test proves that an unknown/future key does not break loading; rollback (reverting the commit) leaves such saves valid.

### J. Age-appropriate movement, education, rest and shopping (youth layer, opening lives only)
- **J1** An opening life can walk the world, use the inn/sleep/bench, buy small items at a merchant and take a free lesson; none of these shows "Children cannot do that yet."
- **J2** Borrowing, business, deadly fights and class-gated actions are refused with a stated reason; no hidden fee anywhere.
- **J3** Old child saves (existing fixtures age 0, 7, 10, 12) keep the current childhood-mode rules exactly (a regression test replays them).
- **J4** Edge: empty inventory and no money are valid (an ordinary child can finish with nothing); the first run with no meta progress works.

### K. No unintended seasonal time skips
- **K1** No P1 action advances more than its stated duration: a lesson takes hours, a walk takes minutes, sleep takes until dawn or a stated time. A single action never advances the calendar by a season (90 days) for an opening life.
- **K2** The first week (7 days) is playable without crossing a season boundary by accident; the first season boundary reached is the winter-to-spring one the opening is designed around.
- **K3** Existing childhood lives keep their season-long steps (J3).

### L. Rollback and regression hygiene
- **L1** P1 is one reviewable commit series that can be reverted without touching existing saves, content or the existing entries.
- **L2** Working rule 6: the regression scenarios below (T1-T10) run in the standard suite; a bug found later adds a scenario.

## 3. Regression fixture specifications

All scenarios use **fixed seeds**, derived RNG only, and compare `serialize(s, 0)` outputs (ignoring `runId`). Helper: `openingRun({seed, startYear, birthSeason})` = `newRun({mode:'custom', seed, race:'human', startAge:10, ...})` then the clock placement from section 0 (this helper is the only place that knows the formula). "Before" snapshots come from the P0A v12 fixtures and from a run created **without** the awakening system installed (a registry toggle in the test).

| ID | Scenario | Setup | Steps | Expected (exact assertions) |
|---|---|---|---|---|
| **T1 Ceremony attended** | cohort of 1 hero + 3 NPCs born in year C-10 | seed 101, year 1300, hero at the plaza 18:30 | `waitUntil(23:00)`, then advance to 00:00 spring 1301 | one record per person; hero `ceremony:'attended'`; witnesses = the 3 NPCs + guardian; talent unchanged; `talentKnown` gained exactly the revealed disciplines; the season tick count is 1 |
| **T2 Ceremony missed** | same | hero stays at home, sleeps at 21:00 | sleep to dawn | hero record `ceremony:'missed'`, household witnesses only, **same talent reveal as T1** (deep-equal talent and `talentKnown`), exactly one record |
| **T3 Travel across midnight** | hero 18:00 on the road start | start a journey at 23:00 whose duration crosses 00:00 | advance travel | record `place: 'road:<origin>'`, not the destination; `s.location` ends at the destination; one record |
| **T4 Sleep across midnight** | hero at the inn | sleep from 22:00 to dawn | - | one record, `ceremony:'missed'`, sleep result (rest restored) identical to a sleep that does not cross the year (control run) |
| **T5 Exact-boundary skips** | hero 23:59 | `advanceMinutes(1)`; separately `advanceMinutes(DAY)`; separately `advanceMinutes(3 years)` | each as a fresh copy | 1 min and 1 day: one record; 3 years: **three cohort resolutions in order** (year C, C+1, C+2), hero processed once, later cohorts empty of the hero |
| **T6 Save/reload around the boundary** | T1 setup | save at 23:00; save at 00:30; reload each and continue | - | all branches serialise byte-identically to the uninterrupted run; `rng` equal; no second record |
| **T7 Old v12 saves** | every `v12_*.json` | load, run 1 day, then force a year boundary | - | adults: `legacy`, no gifts; child_age7: becomes eligible at the year end of its tenth year only (not now); child_age10_human and child_age12_elf: documented rule I2 **[DECISION]**; ended lives: untouched; all `sys` keys other than `awakening` deep-equal their pre-run values |
| **T8 RNG isolation** | seeds 1..20 | create an opening life with and without the awakening system registered; also create a non-opening life with both | compare main `rng` | main RNG identical in all 3 pairs; non-opening lives identical to fixtures |
| **T9 Household ages** | seeds 1..200, start ages 0, 7, 10 | build the household | check ages | guardian >= hero + 16; no negative or future `birthTurn`; siblings consistent; failures list the seed |
| **T10 No seasonal skip** | opening life | for each action available at the start (walk, sleep, small purchase, lesson, wait) run it once | measure `advanceMinutes` | every duration <= its stated maximum; none >= 90 days; turn increments only in the designed boundary |
| **T11 Constants independence** | - | change `AWAKENING_AGE` and `SUCCESSION_MIN_AGE` independently in the test | run T1 and the succession fixture | no effect on the other; `ADULT_AGE` unchanged |
| **T12 Unknown-key tolerance and rollback** | any v12 fixture + `sys.awakening` junk and absent | load/save | - | loads; the key is preserved or dropped by a documented rule; the fixture without it is byte-identical to before |

The determinism harness is shared with the later calendar and combat spikes: *two executions of the same scenario produce identical serialised state; a save/reload at any point does not change the outcome*.

## 4. What P1 must NOT include (scope)
No school or ranking, no new map or art, no investigation, no command combat, no currency change, no family/dynasty, no identity split or v13, no change to the age-16 adult game, no change to the Create screen or Explore Millbrook, no tuition changes, no race or meta-unlock changes.

## 5. Open decisions this spec cannot make
1. The cohort rule **[DECISION]**: birth-year cohort (recommended) versus "age at the boundary". 2. The exact ceremony hours and the place rule for "attended". 3. Awakening for characters already past ten (I2). 4. The household-money rule for opening lives (F4). 5. Whether the youth layer applies to *all* lives aged 10-15 or only opening lives (recommended: opening lives only for P1; the general youth layer is the later DIRECTION_PLAN section 6 item). 6. `SUCCESSION_MIN_AGE` for a planned handoff. 7. The default hero birth season (affects `ageSeasons` 40..43).

## 6. Smallest reviewable first implementation and its rollback (Proposal)
A creation option `opening: 'year_end'` behind `?opening=1`; one new system `src/systems/awakening/` with a season hook and `s.sys.awakening`; a youth rule layer gated by a flag only the opening sets; the fixture file set in section 3. **Rollback:** revert the commit series; saves made during the trial remain valid v12 saves because the extra `sys` key is inert and ignored when the system is absent (test T12).
