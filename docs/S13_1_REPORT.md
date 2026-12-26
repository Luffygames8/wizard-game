# S13.1 report: academic balance and simulation integrity (D45)

Criteria: `docs/S13_1_SPEC.md`. Branch `claude/spatial-prototype`; stable untouched; save version 13.

## Simulation
`scripts/balance-campus.ts` plays each life by actions and choices only: adults are born underworld, walk to Duskhallow and sit the entrance examination; two child scenarios live the opening and accept the Ossuary's letter. No resource is refilled and no scene cleared. 200 matched seeds per scenario; a seed that is never admitted or never offered a place is excluded and counted in "studied". The earlier S13 figures came from a fixture that refilled resources, took the first answer and enrolled by effect; those rows remain as `ctl_…`.

The realistic run found what the fixture had hidden: the second and third year requirements never bound; honours was 0–1% for everyone; learned techniques changed nothing (the "practised" option on a course's paper needed the technique that paper itself teaches).

## Changes
- Each year also asks for the courses a degree needs anyway: all core courses by the end of year two, three courses of one path by the end of year three. Warned after the second term. Students enrolled before this keep the old rules.
- A first-sitting pass by a thoroughly prepared student (study beyond the classes) counts for more in the degree. Honours ≥ 2.45, merit ≥ 2.2.
- Each examination's technique option now needs a technique from another course, learnable earlier.

## Results (degrees as % of graduates: pass / merit / honours)
| Student | Graduates | Held back once or more | Degrees |
|---|---|---|---|
| Exceptional | 100% | 4% | 2 / 56 / 42 |
| Ordinary diligent | 100% | 3% | 12 / 73 / 14 |
| Weak but diligent | 98% | 23% | 50 / 48 / 2 |
| Unprepared examination approaches | 100% | 9% | 46 / 54 / 1 |
| Paid work | 100% | 3% | 91 / 9 / 0 |
| Friendships | 100% | 3% | 90 / 10 / 0 |
| Specialised mastery | 99% | 10% | 17 / 68 / 15 |
| Probation (absent early) | 99% | 19% | 18 / 71 / 11 |
| Weak, on probation | 96% | 59% | 52 / 45 / 4 |
| Neglectful (skips half the terms) | 4% | 100% | — (96% dismissed) |

- What moves results: attendance most (neglect is fatal); then what the other hours go on (study beside classes against work, friends or rest: about 70 points of merit-or-better); then the examination approach; talent; a mentor and techniques a little. Course choice matters for the year requirements, not the degree.
- Children from the opening graduate at 100% with mostly passes and merits.
- No added randomness, quota or forced failure.

## Succession
A predecessor's `graduated`, `capstone`, `expelled`, `dropout` flags and degree rank passed to a successor, opening alumni content, guild discounts, pay and a capstone. They are now kept as `family:…` (knowledge), not the successor's own; successors from older saves are corrected on the next action or season, only where their own record has nothing behind a flag. A successor's year is made of newcomers; ten scenes written for them name nobody and borrow nobody's past.

## Verification
- A whole career through visible controls in both orientations (`scripts/s13-career.mjs`): examination, 12 terms, 31 papers, three breaks, reloads, honours, two further years.
- PENDING: audit, final suite.

## Limitations
- Policies are simple (best odds, rest when worn); a person will differ. Weak and exceptional students are made by class, race and creation points, not by play.
- Honours is within reach of a talented, studious life and rare for others by design; the owner may want it rarer or commoner.
