# S15 report: professional identity and advancement (D46)

Opening-test lives only (`?opening=1`). Save version 13; `s.sys.career` is added lazily.

## Built
- **Standing per craft** from demonstrated work only (forge results, contracts, examinations, treatises, tamed creatures, finished jobs): unknown, noticed, trusted, sought after, the top. Repeats stop counting; easy work caps out; renown in one craft gives nothing in another; a degree alone opens one small inquiry and no more.
- **Work that comes by name**, three kinds that play differently: commissions (make the piece and hand it over), animal cases (handle a creature across seasons, fitted to its temper), inquiries (follow leads, then answer). Seven offers besides.
- **Where to see it:** Character > Standing, "Your name at work".
- **Two repairs, opening lives only:** failed or partial work no longer proves a rank; smiths who are not Blacksmiths can pass rank 2 with superb fine work.

## Departures from the reviewed spec
Commission pay is **not** the reviewed 0.55-0.75 of the piece's value: common pieces are worth 8-60 gold, so that rate would not cover materials. Each ask needs a minimum worth and the right kind of object and pays 45-280 gold, one commission at a time, seasons apart.

## Verification
- Typecheck, 1,563+ unit tests, build, skills and asset checks. `scripts/s15-verify.mjs`: each of the three kinds of work by visible controls, both orientations (Chromium emulation).
- Architect review before building; two Opus audits after (first: ship after fixes, three major; recheck: ship, three minor, fixed).
- Ordinary lives identical to `bf3f87a` (30 wizard, 6 each alchemist, blacksmith, beast tamer).

## Long careers (simulated; ages 16-48; matched seeds)
Standing is 0-4. "Surface" rows live among the living with the built-in class player; graduate, withdrawn, expelled and plain `never:` rows live in Duskhallow with the same player as each other. Those two players differ, so a surface row against a graduate row compares place and player as well as education.

| Life | Lives | Best standing | Work finished | Top discipline rank | Earned |
|---|---|---|---|---|---|
| graduate smith | 84 | 3.79 | 10.3 | 5.4 | 7221 |
| withdrawn smith | 84 | 2.43 | 6.7 | 3.6 | 4892 |
| expelled smith | 79 | 3.10 | 7.6 | 4.4 | 5446 |
| never, smith, surface | 199 | 1.18 | 4.8 | 3.6 | 2011 |
| mentored smith, surface | 197 | 1.19 | 4.1 | 4.3 | 2946 |
| never, smith, Duskhallow | 100 | 0.18 | 0.4 | 1.2 | 1319 |
| graduate tamer | 80 | 1.66 | 14.5 | 4.9 | 3544 |
| never, tamer, surface | 200 | 2.16 | 9.4 | 5.3 | 3793 |
| never, tamer, Duskhallow | 100 | 1.66 | 17.9 | 5.0 | 2768 |
| graduate scholar | 91 | 1.03 | 2.0 | 3.5 | 5431 |
| withdrawn scholar | 91 | 1.67 | 2.4 | 5.8 | 5224 |
| never, scholar, surface | 200 | 3.26 | 3.9 | 5.4 | 3138 |
| never, scholar, Duskhallow | 100 | 2.82 | 3.7 | 6.3 | 4801 |

| Variant (60 seeds) | Standing | Note |
|---|---|---|
| late start (34): smith, tamer | 0.93, 1.57 | progress, with 14 years to do it |
| weak / gifted smith | 1.12 / 1.05 | **attributes make little difference** |
| changes trade at 30: smith, tamer | 1.78, 2.03 | more crafts trusted |
| graduate smith who never writes to anyone | 3.71 | **against 3.79: the network barely matters** |

## Criteria
| # | Verdict |
|---|---|
| 1 three ways of working | Met. |
| 2 renown rules | Met (tests). |
| 3 self-taught can surpass an average graduate | **Met for scholars and tamers. Not met for smiths on standing**: no never-attended smith of 199 reached the top, while 93 of 176 graduate lives did. On discipline rank 35% of them end above the graduate average. |
| 4 late starters, changers, no best route | Met: graduating is best for smiths, staying out for scholars, little between for tamers. |
| 5 money | No runaway: skilled practitioners (standing 2+) earn about 1.5-1.8 times the unskilled in the same row; most lives end nearly broke. |
| 6 ordinary lives, saves, successors, reload | Met. |
| 7 browser and long careers | Met, with the limits below. |

The comparison groups "poor or strong professional networks" and "exceptional practitioners" showed **no meaningful difference**. That is a weakness of this release.

## Representative careers (seeds reproduce with `scripts/career-sim.ts`)
- **Graduate smith, seed 1094 (typical):** top standing, rank 4, 10 pieces of 22 offers, 4 milestones, earned 6,951, broke 11 seasons.
- **Never-schooled smith, seed 1102 (typical):** noticed, rank 3, 9 pieces of 18, earned 1,856, broke 39 seasons.
- **Never-schooled tamer, seed 1083 (typical):** trusted, rank 6, 8 creatures of 16 offers, ends with 1,173.
- **Never-schooled scholar, Duskhallow, seed 1045 (typical):** sought after, rank 6, the academy's specialist work done 4 times without ever enrolling.

## Balance findings
- A young smith without rank or money loses the forge to upkeep and, in Duskhallow, rarely rebuilds it. Real rule, probably too hard there.
- Graduate smiths reach the top standing too readily (over half), which leaves nobody able to pass them.
- A mentor is not simply available: it takes a guild hall, a friend who knows something or a master's regard. A village smith found none.

## Limits
The simulated player is weaker than a person: it chooses sound inquiry answers once two leads are found, does not travel for a forge, and its choices were corrected twice during this phase. No physical phone, no hand playthrough of a career.

## Recommended next
1. Hand-play a self-taught smith to see whether the gap is the game or the player; then, if it is the game, ease the early forge and raise the bar for the top standing.
2. Make relationships matter: clients who return, a patron, a rival (the records exist; little reads them).
3. Make talent visible in professional work.
