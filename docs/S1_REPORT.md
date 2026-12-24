# S1 "After school": report

Opening-test lives only. Acceptance criteria: `docs/S1_SPEC.md`. Branch `claude/spatial-prototype`, save version 12.

## Built
- The curious and the cheery classmate have afternoon places (14:00-19:00) and two activities each: the mill wheel, the marked stone (an errand with a low stone added to
  the town map), a game on the green, a tall tale. Choices are remembered and brought up on a later day.
- One reward ledger (`src/systems/childhood/ledger.ts`); an opening child's lesson and every activity pay only through it. Ordinary lives are unchanged.
- One small core change: a queued follow-up opening scene keeps the person being spoken to (`closeEvent`).
- About two hours per activity, so an afternoon holds two or three.

## Changes to the provisional numbers, and why
| What | Proposed | Now | Why |
|---|---|---|---|
| Lesson practice credit | 0.75 / 1 / 1.25 | 0.35 / 0.4 / 0.45 | A daily pupil reached the cap of 10 in week 4 of 13; now in weeks 10-12 |
| Classmate activity credit | some (proposal) | none | Lessons are S1's only training; specialised training is S3. It also avoids light sessions using up paying slots on the weekly curve |
| Schooling (poorer households) | drawn afresh every lesson | kept from the first lesson | It gave them two disciplines, so 16 credit against 10 for better-off children |

Caps (3 XP sessions a week, 120 a season, 10 / 16, one attribute, +25) are as approved.

## Balance: executed, one season
`npx vite-node scripts/balance-s1.ts -- 8 24`: real actions and scenes, 8 seeds x 4 households (destitute, peasant, commoner, burgher), positions set rather than walked.
Every session of XP came from the one `life` source. No gold was gained by anyone (S1 has no errands).

| Child | XP | Level | Practice credit | Direct attribute | Curious / cheery relationship | Caps first reached (day) |
|---|---|---|---|---|---|---|
| School only | 117 | 2 | 10 | 1 | 0 / 0 | discipline 73, XP 87, attribute 28 |
| Lesson daily + stone ("focused": lessons are the only practice) | 117 | 2 | 10 | 1 | +25.5 / 0 | discipline 73, XP 85, relationship 57 |
| Varied | 117 | 2 | 10 | 1 | +12 / +26 | discipline 82, XP 86, attribute 62 |
| Social (no lessons) | 117 | 2 | 0 | 0 | +18 / +26 | XP 85, relationship 57 |
| Farming everything, every day | 117 | 2 | 10 | 1 | +12 / +26 | discipline 73, XP 85 |
| Minimal (a lesson a week) | 51 | 1 | 4.9 | 0 | 0 / +9 | none |

Relationship figures above 25 include a one-time authored +1 or +2 outside the routine limit. Level 2 gives 1 stat point, so one season gives at most 2 attribute points.

**School only by household** (8 seeds each): destitute and peasant 10 credit, discipline cap day 79, attribute day 32; commoner and burgher 10, day 67, attribute day 24.
**School only by talent** (every discipline forced, commoner): practice tally 10 / 13 / 17.5 / 24 for talent 0 / 2 / 4 / 6, so the multiplier applies exactly once.

**Findings.**
- No dominant strategy: farming everything pays the same as a varied season, or a school-only one in training.
- A focused child does not run out early: the discipline cap of 10 arrives in weeks 10-12 and XP continues to about day 85. The 16 total cannot bind in S1.
- XP does not separate focused from varied children: anyone active three times a week reaches 117. That follows from the approved rule.
- A child who never attends lessons trains no discipline and gets no attribute, but the same XP and more relationships.
- A lesson-only child gets the attribute about five weeks in; a lesson-a-week child never does.

## Longer term (S1 content only, 24 seasons, 1 seed: executed, but NOT the finished game)
Ages 10 to 16 by repeating S1: XP 2,714-2,948 (level 7-8, 7-8 stat points), at most 3 intellect from lessons; minimal child 1,140 XP (level 5). The practice tally
reaches about 275, far past anything that reads it today. **Relationship reaches the 100 maximum** for a child who keeps doing things with the same classmate (+25 a
season): extreme, and recorded in `docs/TECH_BACKLOG.md` for a decision before later seasons pay. These are not predictions: S2-S6 content will change them.

## Audit
Independent Opus `code-auditor` (the named definition loaded in this session): no blocker; one major (saying "I will tell you later" hid the curious classmate's other
activities) and five minor (a fifth weekly session could pay; an open witness question unreachable in the afternoon; the second stone errand read as if the first had
never happened; two test gaps; lessons after 16). The first five are fixed. It also replayed 120 ordinary childhoods on both versions with identical final states.
Left as is: a lesson can still be taken at 16 or later until a profession is chosen (it could before S1; the weekly and season limits apply).

## Not done, by design
S2-S6, errands and money, specialised training, the assessment, random childhood events, the default New Life flow, new art.

## Verification (commit `0f28e73`)
Typecheck; 1324 unit tests; production build; skills and asset checks; terrain hashes identical; spatial smoke 221/221; touch 78/78; opening 46; morning and
schoolroom 79; orchard 135; `scripts/s1-verify.mjs` 61 (portrait and landscape, visible controls); save transfer 15; storage safety 103. The 12-run simulator had no
crashes; it was run before the last audit fixes, which do not touch ordinary lives. Screenshots: `art/screens/s1/`.
**Not verified:** a physical device; how the writing and pacing feel to a player; succession from an opening life end to end. Children are drawn with adult sprites,
and the mill wheel the curious classmate talks about is not drawn on the town map (they stand by the pond).
