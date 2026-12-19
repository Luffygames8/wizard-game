# P1 opening foundation: proposed acceptance criteria and regression fixture specification

**Status: CORRECTED SPECIFICATION (P0B), decisions approved by the owner (D25) and P1 authorised behind `?opening=1`.** Revision 2: the corrections the owner required (negative `bornTurn` (the owner's "birthTurn": the field is named `bornTurn` in the code), all twelve scenarios, control runs for legacy saves, pre-rollover cohort evaluation, ageSeasons 40-43, transit context, solitary awakenings, rollback of opening saves) are included. Anything still undecided is marked **[OPEN]** and is not assumed. Labels follow the Phase XIII package: *Observed* = read in the code at head `9ce11aa` (plus the P0A fixtures commit), *Proposal* = my recommendation.

P1 in one sentence: a new life can start at **age ten on the final evening of the calendar year**, a cohort awakening happens **exactly once per eligible person** at the year boundary, and a ten-year-old can move, rest, shop and attend a free lesson without any single action skipping a season. P1 contains no school, no investigation, no new map and no combat.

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
| NPCs have a `bornTurn` (the owner's "birthTurn": the field is named `bornTurn` in the code) (world turn, negative before the run) and `setNpcAge`. | `state.ts:20` |
| `COMING_OF_AGE = 16`, `START_AGE_YEARS = 16`; succession accepts apprentices aged `COMING_OF_AGE` or more. A second adult-at-16 rule exists in `social/npcs.ts:91`. | `run.ts:21`, `succession/index.ts:32` |
| `doAction` runs the action (travel sets `s.location = dest`) **before** advancing time, so a hook that fires during the advance sees the destination, not the road. | `actions.ts:92-96`, `builtins.ts:279` |
| Any new draw on the run's main RNG at run start shifts every seeded test and fixture. Derived streams (`fork`, `withDerivedRng`) do not. | `rng` / CLAUDE.md |
| Every existing fixture is a deterministic function of its seed except the random `runId`. | P0A |

## 1. Approved decisions (owner, P0B; DIRECTION_PLAN D25) and definitions

Approved: everyone who turned ten during the calendar year awakens naturally on its final night; the ceremony begins at **18:00 on winter day 90**; the awakening **resolves at the midnight year boundary**; **attendance depends on physical location at resolution**; birth seasons are deterministically generated; ceremony attendance, wealth and ceremony quality **cannot change innate awakening results**; a missed ceremony still awakens; **witnesses must actually be present** (a solitary awakening has none); the deceased do not awaken; the living who left town still awaken wherever they are; household wealth is separate from personal money; opening characters may receive an allowance appropriate to their household, **zero personal money stays viable**; **no personal borrowing at ten**; adulthood stays 16; **succession eligibility stays separately configurable** with today's behaviour; **the youth layer applies only to opening-test lives**; existing saves keep their gameplay with **no retroactive awakening rewards or penalties**; gold and the existing save version are preserved where compatible.

Definitions (implementation of the above):
- `AWAKENING_AGE = 10`, `ADULT_AGE = COMING_OF_AGE = 16`, `SUCCESSION_MIN_AGE` (= today's 16, its own constant): **none is derived from another**.
- **Birth turn.** Every person has a world-calendar `bornTurn` (the owner's "birthTurn": the field is named `bornTurn` in the code); **negative values are valid** (born before the run began; the opening cohort's are -37 to -40). The hero's birth turn is the invariant `clock.turn - hero.ageSeasons`. **Birth year** = `floor(birthTurn / 4)` (floor, so negatives work). **Birth season** = `birthTurn mod 4`, deterministic per person (a derived stream keyed by the person), so the cohort spans `ageSeasons` 40-43 on the final evening.
- **Cohort year** `Y`: the year that is ending. A person is in cohort `Y` iff birth year = `Y - 10`. Year index `Y` = `floor((turn - 1) / 4)` where `turn` is the turn **after** the boundary tick.
- **Pre-rollover evaluation.** `seasonTick` increments `turn` and `hero.ageSeasons` **before** calling season hooks, so the hook sees post-increment values. Eligibility is therefore computed from `bornTurn` (the owner's "birthTurn": the field is named `bornTurn` in the code) (invariant under the tick) and `Y = floor((turn-1)/4)`, **never from `ageYears` or `ageSeasons` at hook time** (a child with `ageSeasons` 43 reads 44 = age 11 in the hook, yet belongs to the ending year's cohort).
- **Year boundary** = a season tick whose new `turn` is a multiple of 4. The resolution moment is the absolute minute `turn * SEASON_MINUTES` (independent of how the time was advanced).
- **Ceremony window**: 18:00 on winter day 90 to the boundary. **Ceremony site**: a paving tile (or within 2 tiles of one) on an outdoor Millbrook map; no new map is added.
- **Resolved place** at the boundary: `plaza` (at the site), `indoors` (an interior map), `outdoors` (elsewhere in town), `road` (in transit), or `away` (another location). The hero is `attended` iff `plaza`; `transit` records `road`; otherwise `missed`.
- **Present** = same resolved place and alive. Cohort peers and the guardian who are in Millbrook are at the `plaza` at resolution; nobody else is modelled as present anywhere. **Witnesses** = the living persons actually present with the person awakening; the list may be empty (solitary).
- **Awakening record** (one per person, ever) `s.sys.awakening.people[id]`: `{ eventId, cohortYear, atMinute, place, ceremony, witnesses[], innate{talent, affinities}, presentation{spectacle}, measured: null, phenomena: [], recognition: null }`. `innate` is **copied from the person's birth roll** (never rerolled); NPCs have no talent model yet, so their `innate` is `null` in P1. `presentation.spectacle` (0-2) is drawn from a stream keyed by the event id only, so an ordinary awakening can be spectacular without changing power. `measured` (current energy, estimated potential), `phenomena` (exceptional or divine events) and `recognition` (public consequences) are **reserved and null/empty in P1**: no formulas are invented. **[OPEN]** which tiers the awakening reveals to the player (P1 reveals every discipline's tier through the existing `talentKnown`); and the measurement and potential formulas.
- **Opt-in.** The system acts only for lives that carry `s.sys.awakening` (created by opening creation). Every other life, every existing save, is untouched: no record, no hook effect, no RNG.

## 2. Acceptance criteria

All criteria also require: `npm run typecheck`, the full suite, the 18 v12 fixtures, the v11 and v2 fixtures and the browser suites keep passing; **no `SAVE_VERSION` bump** and no change to any existing field.

**A. Starting age ten.** A1 an opening life has `ageYears` 10 and `ageSeasons` in 40-43 (all four are tested), class none, a generated background with no achievements. A2 one guardian and a deterministic cohort of peers (3-5) are created. A3 Create and "Explore Millbrook" behave exactly as before; the opening is reachable only through the test entry. A4 a saved opening life reloads at the same moment.
**B. Final evening.** B1 the life starts at winter day 90, 18:00, `turn` 3, with no preloaded actions (log, stats empty). B2 the first dawn reads spring day 1. B3 works for any start year.
**C. Exactly once per eligible person.** C1 each living cohort member has exactly one record after the boundary and never a second (reload, repeated boundary, multi-year skip). C2 eligibility is by birth year (cohort `Y`), tested for the four birth seasons and for persons born one year earlier/later (not in the cohort). C3 `hero.char.talent` is identical before and after; only `talentKnown` grows. C4 the dead do not awaken (no record); a living person who is elsewhere awakens there.
**D. Missed ceremony.** D1 staying away from the plaza still awakens the hero exactly once with identical `innate`. D2 attended and missed differ only in `ceremony`, `place`, `witnesses` and the log text. D3 attendance is decided by the resolved place only (tile at the moment of resolution).
**E. Travel, sleep and midnight.** E1 a journey that crosses midnight records `place.kind 'road'` with the origin and destination, `ceremony 'transit'`, **no witnesses**, while `s.location` ends at the destination. E2 sleeping across midnight resolves once, `indoors`, solitary. E3 a skip across several years processes each cohort once, in order, the hero once. E4 1 minute, 1 day, a season and three years give the same single record. E5 save/reload at 23:00, 23:59 and 00:30 gives byte-identical results.
**F. Household ages.** F1 the guardian is at least 18 years older than the hero (derived stream); ages never make a guardian younger than the hero plus 16 years. F2 **negative `bornTurn` (the owner's "birthTurn": the field is named `bornTurn` in the code) values are valid and expected** for everyone born before the run; the check is ordering (guardian born before the hero by at least 64 turns), not sign. F3 the inheritance rule for opening lives: household money is set aside (existing behaviour); personal money is the allowance only.
**G. Separate ages.** G1 the three constants exist separately; G2 changing one in a test does not change the others' behaviour (T11).
**H. RNG.** H1 creation draws from the main RNG exactly as `newRun({startAge:10})` does, and nothing else; all cohort, birth-season, awakening and spectacle draws use derived streams. H2 crossing a boundary does not change the main RNG state. H3 two runs from the same seed give identical serialised state.
**I. Compatibility.** I1 every v2, v11 and v12 fixture loads and round-trips unchanged. I2 a legacy life crossing a year boundary is identical to a control run with the awakening hook removed. I3 no `SAVE_VERSION` bump; v13's purpose stays an owner decision (DIRECTION_PLAN currently earmarks it for education). I4 **rollback safety:** a save made during the opening, loaded with the awakening system absent, loads, plays and saves as an ordinary v12 life (the `sys.awakening` key and the opening flags are inert).
**J. Youth layer (opening lives only).** J1 walking, the inn and sleep, the bench, the market stall (buy and sell) and a free lesson work with no "Children cannot do that yet." J2 borrowing, business, travel between places, deadly fights and class actions are refused with a stated reason. J3 the age 0, 7, 10 and 12 child fixtures keep exactly their current rules and durations. J4 zero personal money is viable (a life can finish the week with none: sleeping on the floor is free).
**K. No unintended seasonal durations.** K1 every opening action takes at most a day (a lesson 3 hours, wait/walk minutes, sleep to dawn); none takes a season. K2 `end_season` remains a deliberate player action. K3 existing childhood lives keep their season-long steps.
**L. Rollback and hygiene.** L1 P1 is one revertable commit series. L2 the twelve scenarios below run in the normal suite.

## 3. Regression scenarios (all twelve are required)

Helpers: `openingRun({seed, birthSeason})` (the single place that knows the clock formula) and `control(run)` = the same life with the `awakening` season hook removed from the registry. Seeds fixed; compare `serialize(s, 0)` ignoring `runId`.

| ID | Scenario | Expected |
|---|---|---|
| **T1 Attended** | `ageSeasons` **40, 41, 42 and 43** (four cases), hero on the plaza from 19:00 | one record per living cohort member; hero `attended`, witnesses = guardian and the living peers present; `innate` equals the birth roll; `talentKnown` revealed; exactly one season tick |
| **T2 Missed** | hero stays outdoors away from the site, then indoors at home-equivalent (inn floor) | `missed`; **witnesses empty (solitary)**; `innate` deep-equals T1's for the same seed |
| **T3 Transit** | journey begins 23:00, crosses midnight | `place.kind 'road'` with origin and destination; `ceremony 'transit'`; no witnesses; `s.location` is the destination afterwards |
| **T4 Sleep** | sleep from 22:00 to dawn at the inn | one record, `indoors`, solitary; recovery equals a control sleep that does not cross a year |
| **T5 Skips** | 1 minute; 1 day; one season; three years, from 23:59 | one record in each; the three-year skip resolves cohorts Y, Y+1, Y+2 in order and the hero only in Y; `atMinute` = `turn*SEASON_MINUTES` for each |
| **T6 Reload** | save at 23:00, 23:59 and 00:30, reload and continue | byte-identical to the uninterrupted run; `rng` equal; no second record |
| **T7 Legacy vs control** | every `v12_*.json` fixture, run through a year boundary with and without the awakening hook | serialised states **identical** (so legitimate seasonal changes cannot fail the test and no awakening effect exists); no `sys.awakening` created |
| **T8 RNG isolation** | seeds 1-20 | `rng` after opening creation equals `newRun({startAge:10})`; crossing the boundary leaves the main `rng` equal to the control run |
| **T9 Household ages** | seeds 1-200, birth seasons 0-3 | guardian at least 18 years older; **negative `bornTurn` (the owner's "birthTurn": the field is named `bornTurn` in the code) accepted**; guardian born before hero by at least 64 turns; every peer's birth year is the cohort year |
| **T10 No seasonal skip** | each action offered at the start | every duration under one day; none reaches 90 days; the only boundary is the designed one |
| **T11 Constants** | change `AWAKENING_AGE`, `ADULT_AGE`, `SUCCESSION_MIN_AGE` one at a time | the others' behaviour unchanged; succession fixture behaves as before |
| **T12 Rollback** | save an opening life before and after the boundary; load with the awakening system removed | loads, plays a season, saves as a valid ordinary v12 life; the opening keys are inert; a child fixture of age 10 is unaffected by the opening flags |

## 4. What P1 does not include
No school or ranking, no new map or art, no investigation, no command combat, no currency change, no family or dynasty, no identity split or version bump, no change to the age-16 adult game, to Create or to Explore Millbrook, no tuition change, no change to races, meta unlocks or geography, no final power, affinity, potential or measurement formulas.

## 5. Open decisions (not assumed)
[OPEN] which tiers the awakening reveals and how; the measured energy and potential estimate; exceptional or divine phenomena; public recognition and social consequences (all architecture-only in P1). [OPEN] allowance amounts (provisional: 0, 0, 1, 2, 4, 6 gold for household classes 0-5). [OPEN] whether the youth layer later extends to all lives aged 10-15. [OPEN] `SUCCESSION_MIN_AGE` for a planned handoff. [OPEN] v13's purpose.

## 6. First implementation and rollback
Creation function `newOpeningRun` (age 10, final evening, derived-stream guardian and cohort), `src/systems/awakening/` (season hook, `s.sys.awakening`), a small flag-based youth layer, the test entry (`?opening=1`, and a build flag for the artifact), the tests above. **Rollback:** revert the commit series; saves made during the trial remain valid v12 saves (T12).
