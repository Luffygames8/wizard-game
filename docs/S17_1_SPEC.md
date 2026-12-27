# S17.1 specification: mastery verification and alternative progression (D49)

Written before implementation. Design detail is added below the criteria after investigation.

## Acceptance criteria
**Verification**
1. All seven tiers are compared under matched place, starting conditions, simulated player and strategy, at: equal ages (20, 30, 40, 47), equal rank, equal practice hours, equal task difficulty, equal equipment and resources, and equal professional opportunity. Early, intermediate and advanced practitioners each appear.
2. Reported per profession: actual success rates (rolled, not only calculated), learning speed, age and seasons to each rank, materials consumed, trials eligible / attempted / passed, seasons spent waiting and on what, professional outcomes.
3. Calculated probabilities and simulated careers are labelled apart, as are controlled experiments and player-achievable careers.
4. Multidisciplinary practitioners are included.
5. Every changed earlier published figure is listed with old and new value.

**Alternative demonstrations**
6. Where smiths and tamers wait is measured before anything changes.
7. Trial difficulty is not reduced globally. No talent rate, coefficient, cap or ceiling changes.
8. Any new route asks for a real accomplishment (exceptional commission, original discovery, difficult animal case, advanced bond, extraordinary craft); routine or repeated work cannot open it.
9. For smith, tamer and scholar, at least one route to the top professional standing is demonstrated with actions a player has, in a reproducible scripted run, without editing state to grant the accomplishment. Rates need not match between professions.
10. Ordinary (pre-integration) saves behave as before. Nothing earned is removed. Save version 13.

## Not in scope
Talent rebalancing; new combat; new professions.

## Findings (30 lives a cell, measured before changing anything)
- **A guard, not a fault seen in play:** passing difficulty 7 straight to the scoring function gives a not-a-number score. The audit found that accomplishments are already capped at 6 on the way in, so no life could reach it; the guard stays, and no published figure was affected.
- Smiths hold a ready breakthrough for about 80 seasons a life with no piece the judges will take.
- Tamers hold one for about 70-100 seasons with no qualifying beast.
- Independent scholars cannot exceed about 40 points against a threshold of 45: client inquiries, capped treatises and contracts are all there is.
- Tamers reach about 38 in simulated play; taming rarer beasts would reach 45, but the simulated player never does it.

## Design
1. **Work already done for others can stand as proof** of a breakthrough: two finished pieces of client work from two different jobs, of difficulty at least min(4, max(3, target rank - 1)), one of them 5 or harder from rank 6, each usable once (a piece already judged does not count). A job done again after it has been spent is new work and counts again: the long cooldowns and the standing each job asks for are the limit. Accepted: a smith's fifth and seventh ranks rest on the same two hardest commissions, and fine work is enough there, where the masterpiece route asks for a unique piece, same trial roll and difficulty. Smiths: commissions. Tamers: difficult cases, without needing a qualifying beast of their own.
2. **Original discoveries count as their own kind of accomplishment**, apart from client inquiries.
3. **A deeply bonded companion** (Bond 5) is an accomplishment, once per animal and per species, for a grown keeper.
4. Nothing already earned is recreated: only work finished from now on counts.
5. **A remarkable case** (added after measurement): a case of difficulty 5 whose final visit is critical measured against the animal itself (a natural 20, or ten over its difficulty before any rank allowance) is its own accomplishment, once in a life, for grown opening lives. Critical results are judged unaided, so talent does not buy it. Why: with every ordinary mark a keeper stood at 43.2 of 45, and the other ways across (a second deeply bonded species, taming uncommon stock) depend on meeting another animal, which was rare in play (two encounters in 600 explorations).
