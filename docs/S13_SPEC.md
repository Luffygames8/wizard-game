# S13: Playable Academy Life (the Ossuary Athenaeum)

Owner authorisation: 2026-12-26, option A of `S13_PROPOSAL.md` (D44). Architect-reviewed; section 10 wins where it is more specific.

**Scope:** the full academy-life layer for the Ossuary Athenaeum, built as a reusable "campus" definition that other academies can later fill in. The other seven academies, and every life that never enrols at the Ossuary, behave as before. No new art, combat, succession, romance, marriage or children.

## 1. Lore it rests on (already in the content; nothing contradicts it)
The Athenaeum is a library of bones under Duskhallow "where the dead teach the dead and, when they find them interesting, the living". Headmaster Magister Orvane (wight, stern, curious) lectures to rows of skulls. Duskhallow has the Pale Court, Sister Ashveil of Morrowen who washes the dead and sings them their names, Gravekeeper Mott and his grave salts, Kestrel's bone ravens, the Lantern Watch, the founder sleeping in his ossuary. Clubs: Candle and Skull, the Quiet Choir. New facts are limited to the people, rooms and customs of student life.

**Tone:** curious, solemn in its rites, often funny, ordinary (bad porridge, borrowed pens, a skull that will not stop correcting you). Not ominous by default.

## 2. Structure
- Four years of three terms and a break (the existing academic calendar; one term is one season). Same programme whatever the age of entry.
- **Paths:** scholarship, remembrancers, archivists. The entrance door sets the first path (main Ossuary door and entrance exam: scholarship). From year 2 a student may change once a year, after a preparation term (a remedial course in the new path). Passed courses, credits and techniques are kept; no course or technique pays twice.
- **Courses:** four core, three per new path, and the four existing necromantic courses for scholarship. Each has a first part and an advanced part; the advanced part teaches a named technique. Credits are given once per part.
- **Graduation:** the existing rules (year 4, 28 credits, capstone), with for campus students the four core first parts and three first parts of their path. Capstone scene by path. Rank pass, merit or honours from examination marks.
- **Under sixteen at graduation:** taken home; still a child; no calling, household costs or adult system is triggered.

## 3. The term
1. **Plan:** two courses and one pursuit (library study, a club, mentor hours, time with friends, independent project, paid or useful work, rest).
2. **Live the term:** the season passes in stretches. It stops for a scene that needs a decision and continues afterwards with the same plan. It never answers a choice. Reload resumes exactly.
3. **Examinations:** at the end of term, one played scene for each course sat, with several approaches. Preparation (attendance, pursuit, mentor, a study companion), rank and attributes, and techniques already known change the odds.
4. **Break:** go home (the existing escorted journey), or stay: a break activity and break scenes.
- Manual lectures, courses and clubs stay available as extra preparation; the planner is never compulsory. There is no daily micromanagement.

## 4. People
- **Seven authored students** of the cohort, each with personality, ambition, strength, weakness and circumstance; one is the roommate. Ages follow the hero's age of entry (within two years).
- **Millbrook classmates** admitted to the Ossuary are the same persistent person, with the same memories, and join the cohort when they arrive.
- **Faculty:** the existing named faculty and mentorship, plus Orvane and Ashveil in scenes.
- Regard moves only through what the player does in their presence, shared time and their own temperament. Friendship and rivalry are read from it, never assigned. Students have regard for one another that moves without the player.
- People know only what they witnessed or were told.
- After graduation they remain persistent people with occupations that follow from who they were; letters, visits and professional meetings can happen in later years.

## 5. Techniques
Named crafts learned from advanced parts (for example Calling a Name True, Reading a Hand, Question the Dead, Holding the Vigil). Each has stated uses: an approach in examinations, choices in academy scenes, the capstone, and a choice in existing Duskhallow events. No flat combat bonuses. Scholarship courses keep teaching magic schools under the existing study limits.

## 6. Failure
- A near thing is not enough at a first sitting and passes at a resit.
- A failed examination may be resat the next term with extra preparation. A failed resit means taking the course again; it is not a strike by itself.
- Warnings: a clear notice whenever the year's credit requirement is at risk (from the second term), naming what is needed. Held back: repeat the year. Held back twice, or repeated misconduct: expulsion. Probation as today.
- One bad roll never removes an otherwise successful student. Expulsion ends the academy career only.

## 7. Room, clubs, correspondence
The room collects keepsakes and letters with where they came from. Candle and Skull and the Quiet Choir have members and activities with consequences. No housing economy, no fees.

## 8. Saves and compatibility
Save version 13. New state is additive under `s.sys.institutions.campus`, created on first use. Students are written into the world only when a campus action is first used. Existing enrolments keep their year, credits and passed courses; the campus reads them. No new main-stream random draws in ordinary lives.

## 9. Acceptance
1. An Ossuary student can plan a term, live it, answer its scenes, sit examinations and see credits, from year 1 to graduation, by visible controls in both orientations.
2. Each of the three paths can be completed to graduation by real actions, entering at ten or twelve and at sixteen or later.
3. A path change works from year 2, keeps progress and cannot be used to earn anything twice.
4. A struggling student is warned, can recover, can be held back, and can be expelled; the life goes on.
5. Friendship, rivalry and mentorship arise from choices; a different set of choices gives different people.
6. Reload at any interruption gives the same result.
7. A graduate under sixteen goes home a child.
8. Older saves load; existing students continue; other academies and ordinary seeded lives are unchanged.
9. About forty substantive scenes; none answered automatically.
10. Balance: academy, mentor-led and self-taught progression compared; no dominant pursuit, farm or unreachable content left unexplained.

## 10. Design decisions from the architect review (2026-12-26)
**Calendar.** One action advances the clock itself to fixed marks in the term (about days 20, 42 and 64 for scenes, 78 onward for examinations, 90 the end), returning at every scene and after every season boundary. A hook before the academic-year hook settles a term ended any other way: an unsat examination is `missed` (no credit, no strike, may be resat). Arriving after about day 25 of a new career starts the first year next term. A leave drops the plan without penalty.
**Graduation (campus students).** Only after the final term's examinations are settled. An unfinished year 4 counts as held back; a student with the credits who lacks only the capstone has a stated grace. Year gates are tuned (9, 17, 25 credits), with warnings from the second term.
**Existing students** (credits already earned when the campus first applies) keep today's graduation rule.
**Campus student** means the campus record exists: made at the first term plan, or on setting out for a new entrant. Looking never creates it.
**People.** Students are written into the world directly from the campus definition (never as ordinary `npc` content, no main-stream draws), held by slot. A successor never meets their predecessor's cohort as classmates. Students have no meter values and a settled loyalty; careers are not rewritten while they study.
**Millbrook classmates** bound for the Ossuary travel with a hero who goes there, even before sixteen, and go home and back with them.
**Entry path** is taken from the door on the letter at set-out.
**Examinations** are events with an ordinary check and always one unconditional approach. Only the outcome marks a sitting done; anything else leaves it due.
**Progression.** Each course part pays once in a life: credits, teaching, craft, proof. No `exam` XP source; teaching uses the study cap. Manual course actions become extra preparation for campus students (no credits); outside credit effects likewise.
**Rank** comes from examination marks, not surplus credits.
**Regard** uses the ordinary relationship values; rivalry is its own measure, and school losses cannot push regard into outright hostility.
**Young graduates** are taken home in every kind of life, and the home marker is cleared.
**Costs** of campus scenes never take health or sanity below a floor.
**Files.** `institutions/{campus,term,exams,cohort,scenes}.ts`; content type `campus`; `institutions_ossuary` content files; one-line student skip in careers; `TermPage.tsx`.

## 11. As built (changes from the sections above)
- Two system files (`campus.ts`, `term.ts`) rather than five.
- The record is made at enrolment; only students enrolled before S13 can keep the old graduation rule.
- Advanced parts open in the third year. A near thing fails a first sitting.
- A new student who arrives too late to plan a term (day 60) begins year one with the next.
- Studying at another academy keeps the Ossuary record; returning takes it up again.
