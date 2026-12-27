# S16 report: professional relationships, patronage and competition (D47)

> **Correction (2026-12-27, S16.1).** The independent-versus-graduate comparison below was confounded: the independent rows were surface humans played by a weaker generic simulated player, the graduate rows wights in Duskhallow played by the trade player. "No independent reaches the top standing" and the unmet standing criterion are artefacts of that. On matched footing independents surpass the median graduate; see `docs/S16_1_REPORT.md`.

Spec: `docs/S16_SPEC.md` (with "As built"). Opening-test lives only; save version 13 (additive private state).

## What the player gets
- Clients who were served well may return and pay a little more; a client let down stops asking.
- Connections from shared work and study that can bring work one step early, though never the very hardest.
- Optional patronage: a sum each season for first call on your work, paused (and saying why) or ended without penalty.
- One rival per craft (smithing, beasts, research) with their own skill; compete, work together, share or walk away.
- Fifteen scenes across the three crafts, and the people shown on the Standing page.

## Balance problems found in simulation and corrected
1. Scenes added new kinds of standing mark, up to about 11 points each against a top threshold of 45. Graduate smiths reaching the top standing went from 6% to 36%. Scene marks now share the 4-point routine-work limit.
2. Classmates' introductions brought the hardest commissions a step early (still 28% at the top). Cutting introductions off at difficulty 4 brought that to 12% but left connections opening no smith commission or tamer case at all (found by the auditor). The limit is now difficulty 5: everything except the very hardest work.

**Where the top standing ends up: 21% of graduate smiths** (200 seeds; 6% before S16). The thresholds are unchanged. Raising the top one from 45 to 52 would bring it to about 3% (estimated from 84 recorded lives, not simulated); no independent reaches it either way. That is yours to decide.

## Final code (`05bc618`), matched seeds (200 per main row, 100 per other row)
| smith row | standing mean | reach 3 | reach 4 | rank | work offers |
|---|---|---|---|---|---|
| graduate | 2.85 | 64% | 21% | 2.72 | 44 |
| never schooled (surface) | 2.69 | 69% | 0% | 2.88 | 45 |
| no connections (controlled) | 2.58 | 58% | 0% | 2.70 | 39 |
| no patron | 2.71 | 70% | 1% | 2.73 | 49 |
| no rival | 2.69 | 69% | 0% | 2.76 | 43 |
| late starter (34) | 1.91 | 0% | 0% | 2.19 | 18 |
| career change at 30 | 2.19 | 20% | 0% | 2.34 | 39 |

- **Networks** change the work offered more than the outcome: without connections against with them, 39 offers against 45 (smith), 30 against 36 (scholar), 43 against 50 (tamer); standing differs by 0.3 or less.
- **Patronage** is close to neutral for a simulated smith: the patron's asks take the place of other offers.
- **Rivals** do not change standing; they add scenes and, for a contest won, some gold.

## Independent smiths against graduates (the open criterion)
The S15.1 criterion "some independents finish above the median graduate in standing and rank" is **met for rank (48%) and not met for standing (0%)**: the graduate median is standing 3 and no independent in the 200 reached 4. By other readings, 69% of independents finish above the graduate *mean* (2.85), and against the graduate with the same seed they finish higher in 26% and level in 40%. Before S16 the graduate median was 2, and 20-28% of independents were above it. The top standing depends on a strong forge and costly metal, and graduates have more gold (median 620 against 258). I did not lower anything to force it.

## Graduate scholars
Graduate scholars stay below self-taught ones (1.53 against 2.90) for the reason given in the S15.1 report: the simulated graduate spends seasons on guild work.

## Verification
See the end of `docs/S15_1_REPORT.md`. Independent audit (Opus): two patronage exploits and seven minor faults, fixed and rechecked; an old save's single commission mark can coexist with the new blade and coat marks (accepted). The auditor then checked the balance corrections and found the over-strict introduction limit; the change to difficulty 5 is covered by a test and the final simulation, not by another audit.

## Limits
Simulated players; no physical device. Teachers are not connections (the game does not record who taught). Scenes exist for three crafts only.
