# S16.1 report: independent professional mastery

Spec: `docs/S16_1_SPEC.md` (written after the work; see its note). Save version 13. Figures: 200 seeds per cell, simulated play on the final code (`scripts/career-sim.ts`), not a human playing.

## The block was a measurement error
S16 compared surface-human independents, played by a weaker generic player, with Duskhallow graduates played by the trade player. Compared on matched footing:

| highest professional standing | graduate | independent, same place | independent, surface |
|---|---|---|---|
| smith: mean / reaches 4 | 2.83 / 19% | 3.41 / 48% | 3.38 / 40% |
| tamer: mean / reaches 4 | 2.28 / 0% | 2.34 / 0% | 2.19 / 0% |
| scholar: mean / reaches 4 | 1.52 / 0% | 2.75 / 0% | 2.12 / 0% |

Share of independents **above the graduate median** standing (same place / surface): smith 48% / 40%, tamer 34% / 20%, scholar 77% / 54%. Graduates were not changed.

## Changes
- Threshold stays 45.
- Three original discoveries for scholars, once each, at research standing 3 and rank 4.
- A treatise counts once per difficulty; all treatises together at most 12 points; a harder one replaces easier ones, so writing order does not matter.
- Declined introductions use up no once-only work; commissions are introduced only to hands of the rank needed.
- A patron whose ask was turned down pauses the stipend until their work is taken; an ended patron is remembered; a half-paid inquiry deducts what was advanced.

## Open
- **No simulated tamer or scholar reaches maximum standing**, graduate or independent. The routes exist in content but the simulated player does not complete them, so they are unproven in play.
- Masterpiece creation: forged "superb" pieces average 0.4 a life for independent smiths in the same place, 2.3 on the surface.
