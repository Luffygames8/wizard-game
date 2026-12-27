# S16 report: professional relationships, patronage and competition (D47)

Spec: `docs/S16_SPEC.md` (with "As built"). Opening-test lives only; save version 13 (additive private state).

## What the player gets
- Clients who were served well may return and pay a little more; a client let down stops asking.
- Connections from shared work and study that can bring work one step early, never the most demanding.
- Optional patronage: a sum each season for first call on your work, paused (and saying why) or ended without penalty.
- One rival per craft (smithing, beasts, research) with their own skill; compete, work together, share or walk away.
- Fifteen scenes across the three crafts, and the people shown on the Standing page.

## Balance problems found in simulation and corrected
1. Scenes added new kinds of standing mark, up to about 11 points each against a top threshold of 45. Graduate smiths reaching the top standing went from 6% to 36%. Scene marks now share the 4-point routine-work limit.
2. Classmates' introductions brought the hardest commissions a step early (still 28% at the top). Introductions now stop below difficulty 4. Result: 12% at final code.

The thresholds themselves are unchanged.

## Final code, matched seeds (200 per main row, 100 per other row)
| smith row | standing mean | reach 3 | reach 4 | rank | work offers |
|---|---|---|---|---|---|
| graduate | 2.63 | 52% | 12% | 2.51 | 43 |
| never schooled (surface) | 2.67 | 67% | 0% | 2.90 | 45 |
| no connections (controlled) | 2.58 | 58% | 0% | 2.70 | 39 |
| no patron | 2.65 | 65% | 1% | 2.67 | 49 |
| no rival | 2.67 | 67% | 0% | 2.75 | 43 |
| late starter (34) | 1.89 | 0% | 0% | 2.17 | 18 |
| career change at 30 | 2.13 | 15% | 0% | 2.28 | 39 |

- **Networks** change the work offered more than the outcome: about 39 offers without connections against 45 with them (smith), 30 against 35 (scholar), 43 against 50 (tamer); standing differs by 0.3 or less.
- **Patronage** is close to neutral for a simulated smith: the patron's asks take the place of other offers.
- **Rivals** do not change standing; they add scenes and, for a contest won, some gold.

## Independent smiths against graduates (the open criterion)
The S15.1 criterion "some independents finish above the median graduate in standing and rank" is **met for rank (50%) and not met for standing (0%)**: the graduate median is standing 3 and no independent in the 200 reached 4. By other readings, 67% of independents finish above the graduate *mean* (2.62), and against the graduate with the same seed they finish higher in 32% and level in 43%. Before S16 the graduate median was 2 and 20–28% of independents were above it. The top rank of work (the hardest commissions, Unique pieces) depends on a strong forge and costly metal, and graduates have more gold (median 553 against 258). Whether an independent should reach the top standing more often is an owner decision; I did not lower anything to force it.

## Graduate scholars
Graduate scholars stay low (1.08) for the reason given in the S15.1 report: the simulated graduate spends seasons on guild work. S16 introductions had briefly lifted them; limiting introductions returned them to the earlier level.

## Verification
See the end of `docs/S15_1_REPORT.md`. Independent audit (Opus): two patronage exploits and seven minor faults, fixed and rechecked; an old save's single commission mark can coexist with the new blade and coat marks (accepted). The two balance corrections above were made after that audit and were not separately audited; they are covered by tests and the simulation.

## Limits
Simulated players; no physical device. Teachers are not connections (the game does not record who taught). Scenes exist for three crafts only.
