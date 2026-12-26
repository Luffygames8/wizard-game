# S13 report: Playable Academy Life (the Ossuary Athenaeum)

Spec: `docs/S13_SPEC.md`. Branch `claude/spatial-prototype`. Stable untouched.

## What a player can do
- A student of the Ossuary opens **Academy** (Start menu; also a button in the academy's town) and plans a term: two courses and one other thing. The term runs, stops at each scene that needs an answer, goes on by itself after it, and ends with a played examination per course. The break can be spent at home or at the academy.
- Three paths (scholarship, remembrancers, archivists), set by the door the letter came through; a change from the second year.
- Fourteen courses with a first and an advanced part; the advanced part teaches a named technique, usable in examinations, academy scenes and three Duskhallow events.
- Seven authored students, one the roommate, plus Millbrook classmates who won a place; regard and rivalry from choices; a room that collects kept things; letters and meetings in later years.
- Failure: a near thing does not pass a first sitting; resit next term; a warning after the second term; repeat the year; dismissal after being held back twice. A young graduate goes home a child.

Code: `systems/institutions/{campus,term}.ts`, content type `campus`, `data/institutions/ossuary.content.ts`, `ui/rpg/CampusPage.tsx`. Save version 13; state is additive under `s.sys.institutions.campus`.

## Differences from the spec
- Two system files, not five (`exams`, `cohort` and `scenes` live in them).
- The record is made at enrolment (not at the first term plan); only students enrolled before this phase can fall under the old graduation rule.
- Advanced parts open in the third year; year gates are 9, 17 and 25 credits.
- Late arrival: the first year begins next term only when the term is too far gone to plan (day 60), not day 25.

## Balance (40 seeds per row, `scripts/balance-campus.ts`)
| Plan | Graduates | Degrees (pass / merit / honours) | Summed magic ranks |
|---|---|---|---|
| Scholarship from 16, ordinary wizard | 100% | 35 / 5 / 0 | 5.6 |
| Remembrancers or archivists from 10 | 97% | 39 / 0 / 0 | 3.7 |
| Strong (attributes 24) | 100% | 0 / 30 / 10 | 5.5 |
| Very weak (attributes 1) | 97% (held back in 30%) | 36 / 3 / 0 | 5.5 |
| Self-taught or mentor-led, 2 or 6 weeks a term, from 16 | n/a | n/a | 3.8, one school |

- The academy gives breadth (four schools or faith, research, techniques, people) rather than a deeper single discipline. No pursuit dominates; paid work is the only one that earns real coin (about 780 over four years).
- **A diligent student almost always graduates.** Failure mostly comes from not working, not from bad rolls. That follows the brief's "one unlucky roll should not destroy a career", but a harsher academy is a one-line change if wanted.
- A child cannot take the ordinary study action, so there is no like-for-like self-taught row from ten.
- Mentor-led and self-taught rows are identical: study hit its season limit either way.
- Three later-life scenes are not reached by the simulation, which stops at graduation; a test covers that they arrive.

## Independent audit
First pass on the campus build: ship after fixes. Fixed: the record was destroyed by studying elsewhere; one old-style lesson put a new student on the old rules (and gave honours); probation could never be lifted; the year left on a fixed date while the hero still studied; plus the warning after the last term, a successor's text naming a stranger, an unsettled wager, regard from people not present, help that did nothing between terms, a classmate stranded at home, a lost term on late arrival, classmates taking trades as children, students who stayed students for ever, an unsat last term carried over, and first marks before any examination. The S12.1 follow-up fixes and threshold change were judged sound (one wording fault, fixed).
Recheck at c47a018: the four major faults fixed; four small new ones and one partly fixed item found and fixed in c31a064. Left as is: the second and third year gates rarely bind for a diligent student.

## Verification
- On the final code (`0398085`): typecheck clean, 1501 unit tests in 105 files, S13 browser check 21/21 in both orientations (plan, scene, reload mid-term, both examinations, year and room pages), and 30 ordinary seeded lives identical to S12.1 (`f86f3e3`).
- Full suite on `c47a018` (before the small recheck fixes): build, skills, assets, terrain, every other browser check (S1-S6, S11, S12, morning, orchard, opening, transfer, storage), spatial smoke 221/221, touch 78/78, all passing.
- Whole careers are tested through real actions: each path, entry at 10, 11 and 16, reload at every third step, failure and dismissal, path change, leaving and returning, the opening child's route with a break at home.

## Limitations
- Only the Ossuary has campus life. Lectures and clubs as extra preparation are used before planning or between terms, not in the middle of a running term.
- In a later generation the year's places are held by newcomers, and only scenes that name nobody are offered.
- The old capstone and graduation flags still pass to a successor (older behaviour, a separate decision).
- Placeholder presentation; no physical phone or hand playthrough of a whole four years. Browser checks cover one term in both orientations.
