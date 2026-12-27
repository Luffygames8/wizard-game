# S17.1 report: mastery verification and alternative progression

Spec: `docs/S17_1_SPEC.md`. Save version 13. Talent tiers, learning rates, aptitude, dedication, season limits, trial knowledge, late bloomers and trial difficulty are unchanged.

Two kinds of figure appear below and are not interchangeable. **Controlled** (`scripts/talent-lab.ts`): talent set by hand, everything else equal, through the game's own roll and practice functions. **Simulated careers** (`scripts/career-sim.ts`): whole lives by player actions, a simulated player, matched seeds; not a human playing.

## What was added (grown opening lives only)
1. Two finished pieces of client work from two different jobs, hard enough, may stand as proof of a breakthrough; each is spent once.
2. An original discovery counts as its own accomplishment for scholars.
3. A deeply bonded companion counts once per animal and per species.
4. A hardest animal case finished brilliantly, measured against the animal itself, counts once in a life. About 3-5% of hardest cases at Charisma 10-14, 10-12% at 18; rank does not raise it. It is a rare extra, not a dependable route.

## Controlled comparison, seven tiers
### Smithing
| tier | rank 1: work (difficulty 14) | rank 1: trial attempts per pass | rank 3: work (difficulty 14) | rank 3: trial attempts per pass | rank 5: work (difficulty 14) | rank 5: trial attempts per pass | seasons to rank 3 / 5 / 7 at 30 practice a season, thresholds granted |
|---|---|---|---|---|---|---|---|
| Ordinary | 45% | 2.0 | 60% | 2.2 | 75% | 2.4 | 15 / 41 / 86 |
| Promising | 45% | 2.0 | 61% | 2.2 | 76% | 2.4 | 13 / 36 / 77 |
| Gifted | 46% | 2.0 | 62% | 2.1 | 78% | 2.3 | 12 / 33 / 71 |
| Exceptional | 46% | 2.0 | 63% | 2.1 | 80% | 2.2 | 11 / 30 / 65 |
| Prodigy | 47% | 1.9 | 65% | 2.0 | 83% | 2.1 | 10 / 27 / 59 |
| Generational | 48% | 1.9 | 68% | 1.9 | 87% | 2.0 | 9 / 25 / 55 |
| Once in an Age | 49% | 1.9 | 72% | 1.8 | 93% | 1.8 | 8 / 23 / 51 |
### Beast handling
| tier | rank 1: work (difficulty 14) | rank 1: trial attempts per pass | rank 3: work (difficulty 14) | rank 3: trial attempts per pass | rank 5: work (difficulty 14) | rank 5: trial attempts per pass | seasons to rank 3 / 5 / 7 at 30 practice a season, thresholds granted |
|---|---|---|---|---|---|---|---|
| Ordinary | 50% | 1.8 | 60% | 2.2 | 70% | 2.7 | never / never / never |
| Promising | 50% | 1.8 | 61% | 2.2 | 71% | 2.7 | never / never / never |
| Gifted | 50% | 1.8 | 62% | 2.1 | 72% | 2.6 | never / never / never |
| Exceptional | 51% | 1.8 | 63% | 2.1 | 74% | 2.4 | never / never / never |
| Prodigy | 52% | 1.8 | 65% | 2.0 | 78% | 2.3 | never / never / never |
| Generational | 53% | 1.8 | 68% | 1.9 | 81% | 2.1 | never / never / never |
| Once in an Age | 54% | 1.7 | 72% | 1.8 | 88% | 1.9 | never / never / never |
### Research
| tier | rank 1: work (difficulty 14) | rank 1: trial attempts per pass | rank 3: work (difficulty 14) | rank 3: trial attempts per pass | rank 5: work (difficulty 14) | rank 5: trial attempts per pass | seasons to rank 3 / 5 / 7 at 30 practice a season, thresholds granted |
|---|---|---|---|---|---|---|---|
| Ordinary | 50% | 1.8 | 50% | 2.7 | 50% | 5.0 | 16 / 48 / never |
| Promising | 50% | 1.8 | 51% | 2.7 | 51% | 4.9 | 14 / 43 / never |
| Gifted | 51% | 1.8 | 52% | 2.6 | 52% | 4.6 | 12 / 38 / never |
| Exceptional | 51% | 1.8 | 54% | 2.5 | 54% | 4.3 | 11 / 34 / never |
| Prodigy | 52% | 1.8 | 56% | 2.4 | 57% | 3.8 | 9 / 29 / never |
| Generational | 53% | 1.8 | 60% | 2.2 | 61% | 3.4 | 8 / 25 / never |
| Once in an Age | 55% | 1.7 | 65% | 2.0 | 68% | 2.9 | 7 / 22 / never |

The last column grants every threshold, so it measures learning alone. "Never" for beast handling is this experiment's practice source (30 a season of one kind), not a finding about careers, where keepers reach rank 6 on average.

## Simulated careers (200 lives a row; 100 for the last group)
"Reach top" is professional standing 4 (score 45). `t0` is Ordinary talent and equals the plain independent row. Waiting is seasons spent holding a breakthrough that cannot yet be attempted.
### smith
| life | lived | standing mean | reach 3 % | reach top % | rank mean | age at rank 3 (share) | age at rank 5 (share) | trials tried/passed | seasons waiting | material/cost | net |
|---|---|---|---|---|---|---|---|---|---|---|---|
| base_grad | 176/200 | 2.84 | 65 | 19 | 3.63 | 40.0 (70%) | - | 1.78/0.92 | 36.0 | 3870 | 755 |
| base_never | 200/200 | 3.35 | 91 | 44 | 4.17 | 33.0 (89%) | 45.0 (8%) | 2.38/1.2 | 44.7 | 4706 | 1472 |
| base_surf | 200/200 | 3.37 | 98 | 38 | 3.52 | 32 (56%) | 40 (12%) | 1.5/0.84 | 66.1 | 4212 | 1810 |
| t0 | 200/200 | 3.35 | 91 | 44 | 4.17 | 33.0 (89%) | 45.0 (8%) | 2.38/1.2 | 44.7 | 4706 | 1472 |
| t1 | 200/200 | 3.5 | 96 | 54 | 4.45 | 33.0 (93%) | 46.0 (14%) | 2.47/1.37 | 46.2 | 4792 | 1487 |
| t2 | 200/200 | 3.52 | 98 | 54 | 4.5 | 32 (94%) | 44 (18%) | 2.44/1.36 | 51.9 | 4790 | 1477 |
| t3 | 200/200 | 3.5 | 96 | 55 | 4.59 | 31 (96%) | 43 (22%) | 2.46/1.41 | 56.5 | 4841 | 1475 |
| t4 | 200/200 | 3.52 | 94 | 57 | 4.75 | 31.0 (95%) | 41.5 (31%) | 2.53/1.48 | 61.9 | 4860 | 1475 |
| t5 | 200/200 | 3.5 | 96 | 54 | 4.73 | 31 (94%) | 42 (34%) | 2.43/1.45 | 69.2 | 4869 | 1434 |
| t6 | 200/200 | 3.52 | 94 | 57 | 5.01 | 29 (94%) | 40 (44%) | 2.41/1.61 | 68.5 | 4931 | 1529 |
| mentor | 100/100 | 3.31 | 92 | 39 | 4.15 | 33 (87%) | 45 (11%) | 2.36/1.16 | 44.0 | 4702 | 1485 |
| poor | 100/100 | 3.34 | 92 | 42 | 4.09 | 34 (87%) | 45.0 (6%) | 2.42/1.15 | 45.4 | 4693 | 1378 |
| rich | 100/100 | 3.51 | 95 | 56 | 4.29 | 31.5 (92%) | 45 (7%) | 2.39/1.3 | 36.2 | 4872 | 1346 |
| late | 100/100 | 2.16 | 19 | 3 | 2.69 | 46 (19%) | - | 1.12/0.5 | 19.2 | 1481 | 653 |
| switch | 100/100 | 2.5 | 46 | 4 | 2.95 | 29.5 (42%) | - | 1.14/0.53 | 53.9 | 1959 | 2459 |
| multi | 100/100 | 3.32 | 92 | 40 | 4.15 | 33 (87%) | 45 (11%) | 2.36/1.16 | 43.8 | 4707 | 1489 |
| multi6 | 100/100 | 3.48 | 94 | 54 | 4.88 | 30 (91%) | 40 (41%) | 2.46/1.56 | 69.5 | 4851 | 1531 |
### scholar
| life | lived | standing mean | reach 3 % | reach top % | rank mean | age at rank 3 (share) | age at rank 5 (share) | trials tried/passed | seasons waiting | material/cost | net |
|---|---|---|---|---|---|---|---|---|---|---|---|
| base_grad | 180/200 | 1.52 | 0 | 0 | 2.79 | 46 (11%) | - | 0.0/0.0 | 1.3 | 27 | 3950 |
| base_never | 200/200 | 3.15 | 77 | 39 | 4.24 | 36 (94%) | - | 0.0/0.0 | 0.0 | 5 | 3614 |
| base_surf | 200/200 | 2.56 | 54 | 43 | 4.91 | 25 (80%) | 38 (52%) | 0.0/0.0 | 3.4 | 4 | 2642 |
| t0 | 200/200 | 3.15 | 77 | 39 | 4.24 | 36 (94%) | - | 0.0/0.0 | 0.0 | 5 | 3614 |
| t1 | 200/200 | 3.25 | 74 | 50 | 4.49 | 34.0 (98%) | - | 0.0/0.0 | 0.0 | 5 | 3720 |
| t2 | 200/200 | 3.39 | 80 | 60 | 4.72 | 32.5 (99%) | - | 0.0/0.0 | 0.0 | 3 | 3790 |
| t3 | 200/200 | 3.6 | 90 | 70 | 5.02 | 31 (100%) | 46.0 (11%) | 0.0/0.0 | 0.0 | 4 | 3999 |
| t4 | 200/200 | 3.61 | 92 | 70 | 5.33 | 29 (100%) | 45 (40%) | 0.0/0.0 | 0.0 | 3 | 4090 |
| t5 | 200/200 | 3.79 | 96 | 83 | 5.71 | 28.0 (100%) | 44 (72%) | 0.0/0.0 | 0.0 | 6 | 4244 |
| t6 | 200/200 | 3.85 | 98 | 88 | 5.93 | 26.0 (100%) | 40.0 (93%) | 0.0/0.0 | 0.0 | 6 | 4306 |
| mentor | 100/100 | 3.02 | 71 | 32 | 4.17 | 37 (93%) | - | 0.0/0.0 | 0.0 | 4 | 3585 |
| poor | 100/100 | 2.98 | 63 | 35 | 4.16 | 39 (91%) | - | 0.0/0.0 | 0.0 | 5 | 3551 |
| rich | 100/100 | 3.35 | 75 | 60 | 4.66 | 32.0 (100%) | - | 0.0/0.0 | 0.0 | 2 | 3839 |
| late | 100/100 | 1.61 | 2 | 0 | 2.76 | 47.0 (4%) | - | 0.0/0.0 | 0.0 | 1 | 902 |
| switch | 100/100 | 1.74 | 3 | 3 | 3.31 | 41.0 (52%) | - | 0.0/0.0 | 0.0 | 642 | 2329 |
| multi | 100/100 | 3.07 | 76 | 32 | 4.18 | 37 (93%) | - | 0.0/0.0 | 0.0 | 5 | 3593 |
| multi6 | 100/100 | 3.88 | 98 | 90 | 5.93 | 26.5 (100%) | 41 (93%) | 0.0/0.0 | 0.0 | 7 | 4294 |
### tamer
| life | lived | standing mean | reach 3 % | reach top % | rank mean | age at rank 3 (share) | age at rank 5 (share) | trials tried/passed | seasons waiting | material/cost | net |
|---|---|---|---|---|---|---|---|---|---|---|---|
| base_grad | 160/200 | 2.71 | 68 | 3 | 5.67 | 29 (91%) | 39 (82%) | 2.19/0.96 | 12.2 | 4 | 2982 |
| base_never | 200/200 | 2.8 | 68 | 12 | 6.16 | 22.0 (97%) | 31.0 (91%) | 3.12/1.29 | 26.3 | 1 | 3613 |
| base_surf | 200/200 | 2.73 | 62 | 10 | 6.2 | 23.0 (100%) | 32.0 (92%) | 2.98/1.28 | 21.9 | 0 | 3925 |
| t0 | 200/200 | 2.8 | 68 | 12 | 6.16 | 22.0 (97%) | 31.0 (91%) | 3.12/1.29 | 26.3 | 1 | 3613 |
| t1 | 200/200 | 2.79 | 68 | 11 | 6.3 | 22 (96%) | 30 (94%) | 3.17/1.4 | 31.0 | 0 | 3639 |
| t2 | 200/200 | 2.83 | 68 | 14 | 6.35 | 21 (98%) | 28.0 (95%) | 3.23/1.43 | 34.2 | 0 | 3643 |
| t3 | 200/200 | 2.77 | 68 | 8 | 6.41 | 20.0 (98%) | 27.0 (96%) | 3.19/1.48 | 38.4 | 0 | 3659 |
| t4 | 200/200 | 2.75 | 68 | 7 | 6.51 | 20.0 (99%) | 25.0 (98%) | 3.24/1.55 | 41.6 | 1 | 3668 |
| t5 | 200/200 | 2.79 | 68 | 10 | 6.53 | 19 (100%) | 24 (98%) | 3.0/1.55 | 45.2 | 0 | 3672 |
| t6 | 200/200 | 2.77 | 68 | 8 | 6.56 | 19.0 (99%) | 23 (98%) | 2.94/1.59 | 48.1 | 1 | 3686 |
| mentor | 100/100 | 2.76 | 66 | 10 | 6.18 | 23 (99%) | 32 (91%) | 3.06/1.3 | 27.2 | 0 | 3589 |
| poor | 100/100 | 2.74 | 66 | 8 | 6.27 | 22.0 (100%) | 32.0 (94%) | 2.95/1.35 | 26.4 | 0 | 3604 |
| rich | 100/100 | 2.8 | 66 | 14 | 6.15 | 23 (95%) | 32.0 (92%) | 3.1/1.29 | 27.5 | 1 | 3628 |
| late | 100/100 | 2.56 | 63 | 1 | 4.52 | 40.0 (74%) | 47 (9%) | 1.65/0.74 | 10.6 | 0 | 1237 |
| switch | 100/100 | 2.76 | 66 | 10 | 5.17 | 22.0 (74%) | 34 (69%) | 1.45/0.74 | 15.9 | 1 | 4070 |
| multi | 100/100 | 2.77 | 66 | 11 | 6.03 | 22.5 (94%) | 32 (87%) | 2.92/1.25 | 29.9 | 1 | 3776 |
| multi6 | 100/100 | 2.72 | 66 | 6 | 6.6 | 19.0 (100%) | 23.0 (100%) | 2.86/1.6 | 47.2 | 1 | 3680 |

## Findings
- **All three professions now reach the top standing in simulated independent play:** smith 44%, scholar 39%, tamer 12% (before this phase tamer 0%). Rates are not equal and were not forced to be.
- **A reproducible route for each:** `npx vite-node scripts/career-sim.ts -- out.jsonl 40 never:smith never:tamer never:scholar` (matched seeds from 1000; for tamers, seed 1006 reaches the top).
- **Talent** raises rank for all three. It raises standing for scholars (39% → 88% reaching top) and somewhat for smiths (44% → 57%), not for keepers (12% → 8%), who are limited by beasts and the rare case.
- **Still waiting:** smiths hold a breakthrough about 45-70 seasons, mostly for work the judges will take; keepers 26-48 seasons, for a suitable beast. A keeper in this simulation usually has one animal, and meeting another is rare (two encounters in 600 explorations). That scarcity is the main open obstacle for keepers and is a content question.
- **Multidisciplinary** (`multi`, `multi6`): little loss of standing against a single craft.
- **Graduates** are not reduced: their figures are the same or slightly higher.

## Previously published figures that changed
| figure | before | now |
|---|---|---|
| S16.1 reach top, independent smith / tamer / scholar | 48 / 0 / 0% | 44 / 12 / 39% |
| S16.1 standing mean, same three | 3.41 / 2.34 / 2.75 | 3.35 / 2.80 / 3.15 |
| S16.1 reach top, graduate smith / tamer / scholar | 19 / 0 / 0% | 19 / 3 / 0% |
| S16.1 reach top, surface independent | 40 / 0 / 0% | 38 / 10 / 43% |
| S17 rank at 47, smith (t0 → t6) | 3.24 → 3.77 | 4.11 → 4.89 |
| S17 rank at 47, tamer | 5.05 → 5.05 | 6.12 → 6.54 |
| S17 rank at 47, scholar | 4.14 → 5.92 | unchanged |
| S17 standing mean, smith / tamer / scholar at t6 | 3.51 / 2.34 / 2.98 | 3.52 / 2.77 / 3.85 |

A correction to an earlier note of mine: a scoring fault at difficulty 7 could not occur in play, because accomplishments are capped at 6; no published figure was affected.

## Accepted limitations
- A spent job can be done again later and counts again (long cooldowns limit it). A smith's fifth and seventh ranks can rest on the same two hardest commissions, with fine work sufficient.
- A player can preview a case visit by reloading and change approach; the gain for the remarkable case is negligible.
- No test covers "once in a life" for the remarkable case.

## Audits
Two passes on the proof work (two major faults fixed: a repeated commission could open breakthroughs; a companion flag passed to successors), then one on the remarkable case (major: it was routine at high rank; fixed and rechecked, verdict ship).
