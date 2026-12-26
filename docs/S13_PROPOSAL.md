# S13 proposal: Playable Academy Life

**Status: proposal for the owner's creative review. Nothing here is implemented or authorised.**

## 1. What exists today (read from the code and content, 2026-12-26)
| Area | Today |
|---|---|
| Calendar | Four years of three terms and a break; held back or expelled for too few credits or absences. Works. |
| Curriculum | 52 courses across eight academies. A course is one menu action: take it, roll an exam, get credits. |
| Lectures | A week per action; quality depends on a generated lecturer. About twelve presses a term to fill it. |
| Faculty | Five named people per academy with research and teaching ratings; one may become a mentor. |
| Identity | One description line each. Two classroom events in the whole game (Skald, Ossuary). |
| Clubs | 16 named clubs that can be joined and have **no** events or members. |
| Students | None. No classmates, friends or rivals inside an academy. |
| Daily life | No plan-a-week at an academy (the childhood planner stops at Millbrook). |
| Accommodation | None beyond one line on arrival ("the bed by the wall is yours"). |
| Examinations | A check per course; capstone event for six academies, none for the Concordium or Grand Forge. |
| Qualifications | Recorded with pass, merit or honours; read by guilds, contracts and magic. Works. |
| Side doors (S12.1) | A remembrancer, war-mage, warden, herd physician, surveyor or archive student gets the academy's ordinary courses. **This is the largest inconsistency.** |

So a child can now win a place in many ways, and what waits for them is a short menu that is the same everywhere.

## 2. Proposed experience
**One term should feel like a short chapter, not twelve identical presses.** The player chooses how to spend the term, watches it lived in a few scenes with named people, and sits an examination that reflects what they actually did.

### The loop
1. **Term plan** (the S4 week planner grown up): choose two courses and one other thing (club, mentor, library, friends, work, rest).
2. **The term runs**, stopping only for scenes: a lecture that goes wrong, a friend in trouble, a choice with a consequence.
3. **Examination week:** one played scene per course, choices informed by what was studied and with whom.
4. **Break:** travel home (Millbrook people have changed and remember), stay on, or take work.

### Pillars, in priority order
1. **People.** Six to eight persistent students per cohort at the academy attended (only that one is generated in detail): a roommate, a rival, two or three potential friends. Classmates from Millbrook who won places appear here.
2. **A distinct place.** Each academy gets one rule of daily life that the others lack, for example: the Skald Dojo rises before light and ranks sparring publicly; the Ossuary studies at night among the dead; Tidewright rebuilds its east wing; the Concordium has no lectures, only disputations.
3. **Specialisation inside an academy.** A **strand** per way in, so a remembrancer studies rites and memory, a surveyor charts coasts. Two or three strand courses on top of the shared core.
4. **Growth that shows.** Courses teach named techniques; the examination asks you to use them.
5. **Home.** A room that records the years (objects, letters), without a housing economy.

## 3. Scope options
| Option | What it is | Size |
|---|---|---|
| **A (recommended): one academy, deep** | The full loop, people, strands and about 40 scenes for one academy; the other seven keep today's menus. Proves the design before multiplying it. | One phase |
| B: all eight, shallow | Term plan and a few scenes each, shared student templates. | One phase, mostly content, thinner |
| C: systems only | Term plan and examinations everywhere, no new people or scenes. | Smallest; does not fix "the same everywhere" |

For option A, I recommend the **Ossuary Athenaeum**: it has the strongest existing identity, takes three different kinds of student (scholar, remembrancer, archivist), and tests strands properly. The **Royal Arcanum** is the alternative if a more conventional first academy is preferred.

Suggested steps for A: (1) spec and architect review; (2) term plan and calendar; (3) students and relationships; (4) strands and examinations; (5) scenes; (6) verification, audit, phone review.

## 4. Technical notes
- Reuse the week planner, the reward ledger, the faculty, the event system and `Qualification`. New private state for students and the term plan is additive, so save version 13 can probably stay.
- Academy rank gains must respect the existing study caps; a balance probe (academy, mentor, self-taught) is needed.
- Art is not authorised, so rooms are text and existing placeholder maps.

## 5. Decisions needed from the owner
1. Scope: A, B or C, and if A, which academy?
2. Tone: warm school life, hard institution, or mixed by academy (recommended)?
3. May classmates at the academy become close friends who matter later? (Romance, marriage and children remain excluded.)
4. Should failing be able to end an academy career (as today), and should the game warn before it does?
5. Should strands be fixed by the door you came through, or changeable after the first year (recommended: changeable)?
6. Should a student admitted young (11 or 12) follow the same four years as one admitted at 16?
