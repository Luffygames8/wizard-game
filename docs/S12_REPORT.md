# S12 report: competitive academy recruitment

Spec: `docs/S12_SPEC.md`. Scope: opening-test lives. Save version stays 13.

## Delivered
- Step 0: no more than three live letters (reproduced first: a late judging left six). The old balance script reported predicted eligibility as delivered
  offers; `PHASE2_REPORT.md` is corrected and the script is retired.
- Academies score demonstrated ability and estimated potential separately; hidden talent, wealth, class and ancestry are never read.
- Free applications from age ten (open and portfolio), invitations for the Concordium and the Grand Forge, limited yearly places, named rivals scored the same way.

## Values changed from the starting ones
| Academy | Threshold | Places | Unnamed cohort | Intake |
|---|---|---|---|---|
| Royal Arcanum | 65 (kept) | 24 → 18 | 300 | autumn |
| Skald Dojo | 48 (kept) | 36 → 24 | 160 | winter |
| Starlight | 50 (kept) | 24 → 16 | 90 | winter |
| Anvil | 48 (kept) | 40 → 24 | 160 | winter |
| Tidewright | 50 → 53 | 34 → 12 | 140 → 240 | autumn |
| Ossuary | 63 → 65 | 20 → 12 | 120 | autumn |
| Concordium | 82 → 66 | 8 | 40 | winter |
| Grand Forge | 80 → 59 | 8 | 40 | spring |

The starting places and cohorts were the architect's assumptions, not owner values. Selection and discipline weights are the owner's, unchanged.
Other changes: a published letter only counts when it helps (sitting is never a mistake); curriculum fit ignores schooling when it would lower it.

## Balance
`scripts/balance-recruitment.ts`, final build, 200 matched seeds in each of 31 plans (6,200 lives, ages 10 to 16, every letter declined so that all academies are measured).
"Eligible" means the full threshold was met; offers can exceed it because specialist and discretionary places sit up to 8 and 10 points below.

Lives (of each scenario) with at least one offer from each academy, % | any offer % | first offer enrolled % | median age of first offer
| scenario | n | Royal | Skald | Starlight | Anvil | Tidewright | Ossuary | Concord | Forge | any | enrolled | age |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| focus_research | 200 | 0 | 0 | 0 | 0 | 0 | 0 | 6 | 0 | 6 | 100 | 13 |
| focus_smithing | 200 | 0 | 0 | 0 | 76 | 0 | 0 | 0 | 7 | 76 | 100 | 12 |
| lessons_only | 200 | 0 | 0 | 0 | 0 | 0 | 0 | 1 | 0 | 1 | 100 | 15 |
| no_teacher | 200 | 0 | 0 | 0 | 35 | 0 | 0 | 0 | 7 | 35 | 100 | 12 |
| late_magic | 200 | 28 | 0 | 0 | 0 | 0 | 62 | 21 | 0 | 64 | 100 | 14 |
| gifted_bond | 200 | 0 | 0 | 100 | 0 | 0 | 0 | 0 | 0 | 100 | 100 | 11 |
| strong_field | 200 | 0 | 0 | 0 | 18 | 0 | 0 | 0 | 7 | 19 | 100 | 12 |
| family_burgher | 200 | 0 | 0 | 0 | 0 | 94 | 0 | 0 | 0 | 94 | 100 | 12 |
| focus_magic | 200 | 78 | 0 | 0 | 0 | 0 | 86 | 19 | 0 | 91 | 100 | 12 |
| focus_bond | 200 | 0 | 0 | 88 | 0 | 0 | 0 | 0 | 0 | 88 | 100 | 12 |
| nothing | 200 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | - |
| skip_smithing | 200 | 0 | 0 | 0 | 76 | 0 | 0 | 0 | 7 | 76 | 100 | 12 |
| gifted_magic | 200 | 100 | 0 | 0 | 0 | 0 | 100 | 100 | 0 | 100 | 100 | 11 |
| gifted_alchemy | 200 | 0 | 0 | 0 | 0 | 100 | 0 | 3 | 0 | 100 | 100 | 12 |
| family_destitute | 200 | 0 | 0 | 0 | 0 | 93 | 0 | 0 | 0 | 93 | 100 | 12 |
| family_gentry | 200 | 0 | 0 | 0 | 0 | 92 | 0 | 0 | 0 | 92 | 100 | 12 |
| focus_alchemy | 200 | 0 | 0 | 0 | 0 | 93 | 0 | 0 | 0 | 93 | 100 | 12 |
| focus_faith | 200 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | - |
| generalist | 200 | 0 | 0 | 5 | 8 | 5 | 0 | 0 | 6 | 15 | 100 | 12 |
| skip_magic | 200 | 78 | 0 | 0 | 0 | 0 | 85 | 19 | 0 | 90 | 100 | 12 |
| gifted_research | 200 | 0 | 0 | 0 | 0 | 0 | 0 | 100 | 0 | 100 | 100 | 12 |
| gifted_martial | 200 | 0 | 100 | 0 | 0 | 0 | 0 | 0 | 0 | 100 | 100 | 12 |
| family_peasant | 200 | 0 | 0 | 0 | 0 | 93 | 0 | 0 | 0 | 93 | 100 | 12 |
| family_noble | 200 | 0 | 0 | 0 | 0 | 92 | 0 | 0 | 0 | 92 | 100 | 12 |
| focus_martial | 200 | 0 | 69 | 0 | 0 | 0 | 0 | 0 | 0 | 69 | 100 | 12 |
| focus_exploration | 200 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | - |
| mixed | 200 | 67 | 0 | 0 | 0 | 0 | 87 | 19 | 0 | 88 | 100 | 12 |
| late_smithing | 200 | 0 | 0 | 0 | 16 | 0 | 0 | 1 | 8 | 19 | 100 | 14 |
| gifted_smithing | 200 | 0 | 0 | 0 | 100 | 0 | 0 | 0 | 99 | 100 | 100 | 11 |
| weak_field | 200 | 0 | 0 | 0 | 100 | 0 | 0 | 0 | 7 | 100 | 100 | 12 |
| family_commoner | 200 | 0 | 0 | 0 | 0 | 94 | 0 | 0 | 0 | 94 | 100 | 12 |

Stages, % of lives: scenario | eligible (met a threshold at some intake) | offer generated | letter delivered | accepted | enrolled
| focus_research | 2 | 6 | 6 | 6 | 6 |
| focus_smithing | 100 | 76 | 76 | 76 | 76 |
| lessons_only | 0 | 1 | 1 | 1 | 1 |
| no_teacher | 100 | 35 | 35 | 35 | 35 |
| late_magic | 76 | 64 | 64 | 64 | 64 |
| gifted_bond | 100 | 100 | 100 | 100 | 100 |
| strong_field | 100 | 19 | 19 | 19 | 19 |
| family_burgher | 100 | 94 | 94 | 94 | 94 |
| focus_magic | 82 | 91 | 91 | 91 | 91 |
| focus_bond | 100 | 88 | 88 | 88 | 88 |
| nothing | 0 | 0 | 0 | 0 | 0 |
| skip_smithing | 100 | 76 | 76 | 76 | 76 |
| gifted_magic | 100 | 100 | 100 | 100 | 100 |
| gifted_alchemy | 100 | 100 | 100 | 100 | 100 |
| family_destitute | 100 | 93 | 93 | 93 | 93 |
| family_gentry | 100 | 92 | 92 | 92 | 92 |
| focus_alchemy | 100 | 93 | 93 | 93 | 93 |
| focus_faith | 0 | 0 | 0 | 0 | 0 |
| generalist | 100 | 15 | 15 | 15 | 15 |
| skip_magic | 79 | 90 | 90 | 90 | 90 |
| gifted_research | 51 | 100 | 100 | 100 | 100 |
| gifted_martial | 100 | 100 | 100 | 100 | 100 |
| family_peasant | 100 | 93 | 93 | 93 | 93 |
| family_noble | 100 | 92 | 92 | 92 | 92 |
| focus_martial | 100 | 69 | 69 | 69 | 69 |
| focus_exploration | 29 | 0 | 0 | 0 | 0 |
| mixed | 94 | 88 | 88 | 88 | 88 |
| late_smithing | 100 | 19 | 19 | 19 | 19 |
| gifted_smithing | 100 | 100 | 100 | 100 | 100 |
| weak_field | 100 | 100 | 100 | 100 | 100 |
| family_commoner | 100 | 94 | 94 | 94 | 94 |

Per application, all scenarios: academy | route | applications | offered % | refused full % | below standard % | median score
| Royal | open | 32333 | 7 | 1 | 91 | 44.4 |
| Skald | open | 31000 | 4 | 3 | 94 | 20.3 |
| Starlight | open | 31000 | 5 | 8 | 87 | 34.7 |
| Anvil | open | 31000 | 9 | 15 | 76 | 27.3 |
| Tidewright | open | 32333 | 13 | 46 | 41 | 46.1 |
| Ossuary | portfolio | 32333 | 9 | 7 | 84 | 48.5 |
| Concord | invitation | 2235 | 27 | 2 | 71 | 56.2 |
| Forge | invitation | 326 | 89 | 7 | 4 | 65.2 |

## What the numbers say
- **No background advantage.** All six households with the same plan: 92-94%. All children have no money.
- **No teacher:** 35% (smithing), against 76% with one. **Skipping the Assessment** closes no open or portfolio route (smithing 76/76, magic 90/91).
- **Late bloomers** (from 13): magic 64%, smithing 19%. **Weak and strong cohorts** move Anvil from 100% to 19%: competition is real there, and smithing is sensitive to it.
- **Focused beats broad:** focused magic, bond, alchemy, smithing and martial plans 69-93%; three interests 15%. Research with magic is strong (88%).
- **Closed or nearly closed:** pure research 6%, lessons only 1%, faith 0%, exploration 0%, nothing 0%. Faith and exploration have no academy that weights them above 20%.
- **Exceptional talent with practice is close to certain.** At the maximum talent, focused from ten, every plan gets its academy (the Concordium went from 58% to
  100% after the audit fixes, mostly because sitting no longer lowers a score and an invitation now survives a refusal). Talent is never read, so talent without a
  record gets nothing. A trial with 4 places and a cohort of 200 still gave 95%, so the values were left. **For the owner:** if "once in an age" should still sometimes be
  turned away, it needs a chance element or much stronger rivals, not fewer places.
- **Limited places bind at only some academies.** Tidewright, Anvil, Skald and Starlight turn qualified applicants away; at the Royal Arcanum and the invitation academies the threshold decides almost alone.
- **Offers come early:** the median first letter is at 11 to 14. Eight-season letters can lapse while the child is still young.
- Acceptance leads to enrolment in every case measured (delivered = accepted = enrolled).

## Audit (independent, read-only): ship after fixes
Fixed: a refusal could say "filled its places" when places were empty; an open application survived enrolment and was judged years later; sitting the Assessment
could lower a portfolio or invitation score; the old balance script crashed; a refusal told the player to apply again where that was impossible; an academy could
invite its own student; a named child's record could shift between years; the old-save test did not test an old save; the offer's last-season boundary was untested.
Left as is: a student already enrolled still receives letters, which reserve places (the S11 behaviour). Not measured by the matrix: a full hand, waiting answers and
overlapping reservations (covered by unit tests only).

## Verification
Final code: typecheck; 1458 unit tests; build; skills and asset checks; terrain hashes; browser checks `s1`-`s6`, `s11`, `s12` (new, 17/17), morning, orchard,
opening, transfer, storage; smoke 221/221; touch 78/78. Ordinary seeded lives (30 per meta level) are identical to the pre-S12 build apart from run time.
Chromium emulation only; no physical phone. Nobody has played a life through to an academy by hand.

## Replaced tests (`recruit.test.ts`)
"asks more of each higher tier…", "judges each published sitting once…" and the step-0 three-letter test: offers no longer come from judging the Assessment.
Their replacements are in `intake.test.ts`; journey tests now deliver a letter directly.

## Limitations
- Named classmates who win a place do not leave Millbrook. Ordinary lives do not use the intake. Opening heroes no longer sit entrance exams, even once grown.
- Mastered techniques and accomplishments have no data yet, so their weight is spread over the other ability parts.
- Old unpublished sittings now lead only to a possible invitation; letters already issued stand.

## Recommended next phase
1. A hand playthrough from ten to an academy (this is the major integrated milestone for a phone review).
2. Then academy life as played content, with routes for faith, exploration and pure study.
