# S11: recruitment, and leaving for an academy

Part of the authorised phase that follows the first season (design handoff, issue #2). Builds on S10 (the Assessment) and v13.

## What the player sees
- When Assessment results arrive, letters offering a place may come with them, or a plain word that none did.
- An offer needs no examination and no money, and stands for two years (8 seasons, counting the one it arrives in). At most three at once: a letter already held is kept, and new ones fill only free places.
- "Accept an offer and set out": two weeks, escorted. An opening child arrives at the academy, studies there through the menus (academy cities have no walking map), can be taken home in a break or on leave, and travels back.
- Character page: offers that stand, qualifications with their rank.

## Who is offered what (provisional, for review)
| Academy tier | Share of the cohort | Least letter |
|---|---|---|
| 2 | top 30% | E |
| 3 | top 15% | D |
| 5 | top 2% | B |

The letter read is the one the academy teaches: magic academies take the better of magic and research; the others take martial, bond, smithing or alchemy. No academy teaches faith or exploration. Highest tier first, then best letter.

## Edge cases
- Graduated, expelled or current academies never write again. A new sitting is judged once; standing offers are kept.
- No offers closes nothing: the Assessment can be sat again, and the entrance examination is open from sixteen (or coming of age). An opening child without an offer cannot sit it earlier (provisional, for review).
- The season in which leave ends never counts as an absence. A second place never changes where home is. After a place has ended there is one escorted journey home.
- Growing up or coming of age ends childhood schooling but not a running place.
- At the academy an opening child's lectures draw only academy and club events; roads, exploring and the city stay closed to them; "Go home and sleep" exists only in Millbrook.
- Being away from a term without leave is a strike, as for anyone.

## State
`sys.institutions.letters`, `judged`, `home`: lazily added, so no save bump beyond v13.

## Not included
Visiting classmates at the academy, academy-specific childhood scenes, moving the family, and ordinary (non-opening) lives sitting the Assessment.

The rest of the cohort improves from a mean of 12 at the first sitting by 4 a year, to 24 (`score.ts`). Tuned with the script retired in S12: see `PHASE2_REPORT.md`. Offers no longer follow from the Assessment alone: see `S12_SPEC.md`.
