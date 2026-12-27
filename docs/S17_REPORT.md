# S17 report: talent, mastery and exceptional potential (as built)

Spec and reasoning: `docs/S17_SPEC.md`. Curve comparison: `node scripts/xp-curves.mjs`. Applies to opening-test lives; ordinary lives keep the old rules. Save version 13 (one additive private key, `s.sys.mastery`).

## What was built
- Seven learning multipliers 1.00-2.40 and a smooth season limit: unchanged up to today's cap, then bending toward cap + 0.3 x talent x cap. Counted on the season's running total, so splitting practice gains nothing.
- Dedication: up to +0.25 learning after 80 completed seasons of meaningful practice (20 XP); never reset. Ordinary reaches 1.25, between Promising and Gifted.
- Aptitude on professional rolls (0 / 0.2 / 0.5 / 0.9 / 1.5 / 2.3 / 3.5 points), growing with rank; never a damage bonus; criticals judged unaided.
- Trial knowledge (+1 per failed trial at the same rank, at most +3) and insight from difficult real work (at most +1).
- Late bloomers: about 8% of lives, one tier in one discipline between 25 and 45, never announced before practice reveals it.
- Technique variants: an architecture seam (`aptitudeOf`) only; no catalogue.

## Season limit, analytic (years to smithing rank 5)
| practice a season | Ordinary before / after | Once in an Age before / after |
|---|---|---|
| 15 | 23.8 / 23.8 | 10.0 / 10.0 |
| 30 | 12.0 / 12.0 | 9.0 / 6.0 |
| 60 | 9.0 / 7.3 | 9.0 / 5.3 |

With dedication an Ordinary smith at 30 a season takes 11.3 years. XP requirements were not reduced.

## Seven tiers, simulated careers (200 seeds each, independent, trade player; tier 0 to tier 6)
| | smith | tamer | scholar |
|---|---|---|---|
| rank at 30 | 2.29 → 2.53 | 4.45 → 5.05 | 2.81 → 4.25 |
| rank at 47 | 3.24 → 3.77 | 5.05 → 5.05 | 4.14 → 5.92 |
| reached rank 5 (median age) | 8% (44) → 20% (36) | 68% (26) → 68% (20) | 30% (45) → 100% (31) |
| highest standing, mean | 3.41 → 3.51 | 2.34 → 2.34 | 2.75 → 2.98 |
| practice lost to the season limit | 0% → 5% | 0% → 9% | 8% → 10% |
| pieces forged / work done | 46.8 → 43.1 forged | 20.6 → 20.9 jobs | 9.4 → 11.5 jobs |
| net from the trade | 1223 → 1253 | 3232 → 3307 | 3736 → 4345 |

**Binding constraints.** Scholars are limited by XP, so talent shows fully. Tamers' *final* rank is limited by trials and qualifying beasts, so talent changes when they arrive, not where. Smiths are limited by waiting for a judgeable piece and a passed trial, so talent shows only modestly. Trial requirements were not changed: easing them is an owner decision.

## Who beats whom
Chance of success at rank-appropriate work (difficulty 14): untrained Prodigy 37%, untrained Once in an Age 39%, Ordinary expert 60%, Once-in-an-Age expert 78%.

## Other careers (same simulation; highest standing, smith / tamer / scholar)
| | standing |
|---|---|
| independent baseline | 3.41 / 2.34 / 2.75 |
| mentored | 3.39 / 2.35 / 2.70 |
| poor household | 3.37 / 2.35 / 2.63 |
| wealthy household | 3.40 / 2.35 / 2.75 |
| started late | 2.13 / 2.10 / 1.61 |
| changed trade | 2.55 / 2.35 / 1.71 |

Late blooming was drawn in 8-9% of lives.

## Unchanged elsewhere
- Academy (40 seeds, opening children, faith and research paths): graduation, honours, marks and techniques identical before and after.
- Character level (40 seeds, smiths and tamers): differences of -0.08 to +0.35 of a level.

## Verification
Two independent audit passes: one major fault (style practice with no season limit) and minor ones fixed; the recheck found the fix's test could not fail, now corrected.

## Not measured or not demonstrated
- The combined aptitude advantage for all seven tiers against the ~2% to ~35% targets. Only the ends were calculated: 78% against 60% at difficulty 14 (about 30% more successes).
- Multidisciplinary specialists; materials consumed (only pieces forged); waiting time in seasons (only age at rank and trial counts).
- Combat strength beyond character level; techniques outside the academy.
- Untrained prodigy and equal-hours comparisons are calculated, not simulated careers.
- No human playthrough and no physical phone. Whether the aptitude targets (~2% to ~35%) feel right is unjudged.
