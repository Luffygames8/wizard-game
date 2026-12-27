# S17 proposal: talent, mastery and late bloomers (read-only; NOT authorised for implementation)

## 1. What the game does today
- Seven tiers per discipline, rolled at birth with weights 40, 28, 16, 9, 4.5, 2, 0.5 (of 101). Hidden until practice reveals them. A race with a strong magic affinity can lift magic one tier.
- Talent is a **learning multiplier only**: 1, 1.15, 1.3, 1.5, 1.75, 2.05, 2.4 on XP gained (`core/progress.ts`), on childhood practice, and on how fast rival applicants prepare. It adds nothing to any roll. Affinity multiplies by up to 1.5.
- Attributes decide rolls; rank adds to them. Talent and attributes are independent.
- Rank r costs `xpBase × rankCurve[r]`. Outside the profession the cost is 1.5×, and 2× again past the old cross-training cap. Nothing is capped by talent.
- Each XP source has a season cap applied **after** the multiplier. Ranks from 2 up also need proof or a breakthrough trial.

**Consequence:** talent matters to a light or unfocused practitioner and matters much less to a busy one, who is stopped by season caps and by proof gates that talent does not speed. Nobody planned that trade-off; it follows from where the cap sits.

### Arithmetic (XP only, ignoring gates, one steady source)
| cumulative XP to rank | r1 | r2 | r3 | r4 | r5 | r6 | r7 |
|---|---|---|---|---|---|---|---|
| smithing | 84 | 280 | 546 | 910 | 1414 | 2114 | 3094 |
| research | 50 | 150 | 330 | 630 | 1080 | 1730 | — |
| bond | 90 | 270 | 540 | 936 | 1512 | 2322 | 3438 |

A single source worth 30 XP a season with a season cap of 40 reaches smithing rank 5 in 11.8 years at Ordinary, 9.1 at Gifted and 8.8 at Once in an Age. Without the cap the last figure would be 4.9: the cap takes most of the top tier's advantage from anyone who works steadily.

## 2. Controlled comparison
100 matched seeds per tier, never-schooled lives, only the trade's own talent changed (controlled: a player cannot choose it). Code `05bc618`.

| tier | smith rank / standing / reach 4 | scholar rank / standing / reach 4 | tamer rank / standing / reach 4 |
|---|---|---|---|
| 0 Ordinary | 2.91 / 2.67 / 0% | 3.95 / 2.90 / 5% | 4.98 / 2.35 / 0% |
| 1 Promising | 2.98 / 2.76 / 0% | 4.25 / 3.10 / 22% | 4.98 / 2.35 / 0% |
| 2 Gifted | 3.02 / 2.79 / 0% | 4.51 / 3.28 / 33% | 4.98 / 2.35 / 0% |
| 3 Exceptional | 3.01 / 2.72 / 0% | 4.70 / 3.27 / 37% | 4.98 / 2.35 / 0% |
| 4 Prodigy | 3.19 / 2.75 / 0% | 4.93 / 3.40 / 46% | 4.98 / 2.35 / 0% |
| 5 Genius | 3.06 / 2.74 / 0% | 5.22 / 3.54 / 61% | 4.98 / 2.35 / 0% |
| 6 Once in an Age | 3.03 / 2.71 / 0% | 5.47 / 3.48 / 56% | 4.98 / 2.35 / 0% |

**What talent does today depends on what limits the discipline.**
- **Scholar:** study XP is the limit, so talent has a large, steady effect on rank and on the top standing.
- **Smith:** materials, gold and proof are the limits. Talent is worth about a quarter of a rank and nothing in standing.
- **Tamer:** the simulated tamer reaches the same rank (about 5) at every tier. Talent has no visible effect by the end of a life; it may still bring that rank sooner, which this table does not measure.

So one set of seven tiers means three different things. Item 1 below would change smiths little (their limit is not the season cap) and would need to be judged per discipline; an implementation should first decide what talent is meant to buy where XP is not the limit (for example, better odds at breakthroughs, or less material spoiled while learning).

## 3. Proposal
Keep: seven tiers, no ceilings, talent never adds to a roll, demonstrated work decides rank and standing.

1. **Season caps that stretch.** Replace the hard cap with `gain = C·(1 − e^(−x/C))`, `C = cap·√M` where M is the talent multiplier. Practice always yields something, ever less; talent raises the ceiling of a season (×1.55 at the top) rather than of a life.
2. **Dedication.** A practice bonus `1 + 0.25·min(1, n/200)`, n = seasons in which the discipline was practised. Fifty steady years lift an Ordinary practitioner to the pace of an Exceptional beginner's early years, never above a talented one with the same history.
3. **Demonstrated performance.** Unchanged: proof and breakthroughs gate rank 2 and up for everybody.
4. **Breakthroughs.** Each failed trial adds +1 to the next attempt at the same threshold (max +3). Exceptional work (top difficulty, superb result) may stand in for one proof, not for a trial.
5. **Late bloomers.** A few lives (about 8%) carry one discipline that gains one tier at a hidden age between 25 and 45. Derived from the life's seed, so reloading cannot change it. It is discovered by practising, not announced.
6. **Specialisation and breadth.** No penalty for breadth beyond time and the existing cross-training cost. A second penalty would punish the life this game is about.
7. **What tiers mean.** Ordinary: steady, capable of mastery over a long dedicated life. Gifted: reaches the same work years sooner and wastes less of a busy season. Once in an Age: compresses a career into a decade, and still has to do the work and pass the trials.
8. **Abilities and combat.** The ability catalogue should require rank and proof, never a talent tier. Talent may offer variants (a different form of a technique), not stronger numbers, so combat balance does not depend on birth.

### Effect on the arithmetic (smithing rank 5, one source of 30 XP a season, cap 40)
| | today | proposed, new to it | proposed, after 25 years' practice |
|---|---|---|---|
| Ordinary | 11.8 y | 16.7 y | 15.5 y |
| Gifted | 9.1 y | 13.5 y | 12.5 y |
| Once in an Age | 8.8 y | 8.3 y | 7.8 y |

The soft cap restores a clear spread between tiers but is much slower than today below the top, so `xpBase` would need to fall by roughly 30% to keep the Ordinary pace. Tune by simulation, not by this table.

## 4. Other games, from general knowledge (not freshly researched)
- *RimWorld*: passions raise learning rate, and a daily soft cap slows heavy practice. Close to item 1.
- *Bannerlord*: hard learning limits from attributes; widely experienced as a wall. A reason to keep no ceilings.
- *Kingdom Come: Deliverance* and *Skyrim*: learning by use, with teachers as accelerants. Proof gates here already do what trainers do there.
- *Crusader Kings*: congenital traits that shape a life without ending options; inheritance of traits is out of scope here.

## 5. Risks and what implementation would need
- Changing the curve changes every existing save's pace: it needs a decision on whether old lives keep the old rule (recommended: opening-test lives only, as now).
- Season-cap changes touch every power system, combat included: a balance pass and simulator matrix before acceptance.
- Practice-season counts are new private state; late-bloom derivation must use a keyed seed.

## 6. Owner decisions needed before any implementation
1. Should talent be felt more by busy practitioners (item 1), or is today's compression acceptable?
2. Should dedication narrow the talent gap (item 2)?
3. Should late bloomers exist, and be hidden?
4. Should talent ever grant ability variants?
