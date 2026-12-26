# S13.1 report: academic balance and simulation integrity (D45)

Criteria: `docs/S13_1_SPEC.md`. Branch `claude/spatial-prototype`; stable untouched; save version 13.

## Simulation
`scripts/balance-campus.ts` plays each life by actions and choices only: adults are born underworld, walk to Duskhallow and sit the entrance examination; two child scenarios live the opening and accept the Ossuary's letter. No resource is refilled and no scene cleared. 200 matched seeds per scenario; a seed that is never admitted or never offered a place is excluded and counted in "studied". The earlier S13 figures came from a fixture that refilled resources, took the first answer and enrolled by effect; those rows remain as `ctl_…`.

The realistic run found what the fixture had hidden: the second and third year requirements never bound; honours was 0–1% for everyone; learned techniques changed nothing (the "practised" option on a course's paper needed the technique that paper itself teaches).

## Changes
- Each year also asks for the courses a degree needs anyway: all core courses by the end of year two, three courses of one path by the end of year three. A paper waiting for its resit does not yet count against the year. Warned after the second term. Students enrolled before this keep the old rules.
- A first-sitting pass by a thoroughly prepared student (study beyond the classes) counts for more in the degree; a paper once failed never does. Honours needs an average of 2.45 and no repeated year; merit 2.2.
- Each examination's technique option now needs a technique from another course, learnable earlier.

## Results (200 seeds; degrees as % of graduates: pass / merit / honours)
| Student | Graduates | Dismissed | Held back once or more | Degrees |
|---|---|---|---|---|
| Exceptional | 100% | 0% | 4% | 4 / 59 / 37 |
| Ordinary diligent | 100% | 0% | 3% | 19 / 72 / 9 |
| The same with resources refilled | 100% | 0% | 3% | 19 / 72 / 9 |
| Weak but diligent | 98% | 2% | 18% | 66 / 33 / 1 |
| Unprepared examination approaches | 100% | 0% | 7% | 58 / 42 / 0 |
| Paid work | 100% | 0% | 3% | 96 / 4 / 0 |
| Friendships | 100% | 0% | 3% | 96 / 4 / 0 |
| Specialised mastery | 99% | 1% | 9% | 22 / 69 / 10 |
| Probation (absent early) | 100% | 0% | 15% | 25 / 67 / 8 |
| Weak, on probation | 96% | 4% | 48% | 62 / 36 / 2 |
| Skips a third of terms | 62% | 38% | 66% | 25 / 69 / 5 |
| Skips half of terms | 39% | 61% | 94% | 20 / 77 / 3 |
| Careless in everything but attendance | 95% | 5% | 29% | 96 / 4 / 0 |
| Neglectful (careless and skips half) | 1% | 99% | 100% | — |

- What moves results: attendance most for whether a student finishes; what the other hours go on most for the degree (study beside classes against work, friends, rest or clubs: roughly 75 points of merit-or-better); then the examination approach; talent. A mentor and techniques move it a little. Refilling resources changes nothing.
- Never-admitted lives are left out of each row (about 10% of ordinary, 31% of weak and a third of child seeds), so rows with different admission are not strictly matched and "weak" is a selected group. All lives start with every meta unlock, which the underworld races require.
- No added randomness, quota or forced failure.

## Succession
A predecessor's graduation, capstone, expulsion, withdrawal and degree rank passed to a successor. They are now kept as `family:…` (knowledge), not the successor's own; successors from older saves are corrected on the next action or season, only where their own record has nothing behind a flag. A patron, recommendation or library privilege no longer passes at a new succession (existing successors keep theirs: they cannot be told apart from earned ones). A successor's year is made of newcomers; ten scenes written for them name nobody and borrow nobody's past.

## Independent audit
Ship after fixes. Fixed: honours after a repeated year; a pending resit costing the year; an unsupported attendance claim (the simulator's skipping lined up with the last term); inherited capstones and patrons; thorough marks after failures.

## Verification
- A whole career through visible controls in both orientations (`scripts/s13-career.mjs`): examination, 12 terms, 31 papers, three breaks, reloads, honours, two further years.
- Final verification results are in `docs/S14_REPORT.md`.

## Limitations
- Policies are simple (best odds, rest when worn); a person will differ. Weak and exceptional students are made by class, race and creation points, not by play.
- Honours is within reach of a talented, studious life and uncommon for others by design; the owner may want it rarer or commoner.
