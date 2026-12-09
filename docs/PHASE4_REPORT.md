# Phase 4: Academies

What the roadmap asked for, and what is in the code.

## Academic years
- Four years: Foundations, Specialisation, Advanced Practice, Mastery and Capstone (`academylife.ts`).
- Each year is three terms and a break (season index 3).
- At year end you advance if you hold about 60% of the credits expected so far. Otherwise you repeat the year; a second hold-back means dismissal.
- Graduation now also requires the final term of year 4. A student who enters at 16 graduates at about 20 (tested).
- Entry: from age 10. Tier-4 and tier-5 academies admit only up to 18. Children pay fees from the family purse they will inherit.
- Older saves: an enrollment with no year is placed in the year that matches its credits.

## Academy mode
- Active during term while you are at the academy and not on leave. Priority 45, story pace 0.35, so the Calamity advances slowly but still reaches the academy.
- Only academy, study, childhood and self actions are allowed (plus ending the season). Others are refused even by direct call: "Classes are in session: wait for the break or ask for leave."
- Breaks, approved leave, withdrawal, dismissal and graduation return the game to world mode.
- The stored mode is now re-synced after every season, so saves record the right mode (it survives save and load; tested).

## Faculty and mentorship
- Each academy has five named faculty (Dean, two Professors, two Lecturers), created once per life. They are ordinary NPCs, so they age and can die.
- Research skill (3–10) and teaching quality (1–10) are rolled independently: a great researcher can be a dreadful teacher.
- **Attend lectures** (one week): discipline XP, character XP and exam preparation all scale with the lecturer's teaching quality, and the result text says how good the lectures were. Your mentor's lectures count 1.5×. Lectures can draw academy and Calamity events.
- **Mentorship:** ask a faculty member you know (relation 10+ or 8+ credits). It opens the restricted collection, and on graduation gives a recommendation worth +5 prestige.
- Preparation from lectures lowers course check DCs.

## Leave and absence
- Request leave for 1, 2 or 4 seasons (only in good standing). No tuition is due and the academic year pauses.
- Leave ends by itself or early with **Return to the academy**. Credits, year and relationships are kept (tested).
- Missing two term seasons away from the academy without leave is a misconduct strike.

## New content
- Tier-5 cities Aetherfall (heartlands) and Anvilspire (ironpeaks).
- Tier-5 academies: the Concordium Arcanum (magic) and the Grand Forge Collegium (smithing).

## Checks
- 460 tests pass, including 7 new ones in `academylife.test.ts`. Typecheck and build are clean.
- Simulator, 12 runs: 25% wins, mean age 52.3, no crashes.
- Three older tests depended on lucky seeded rolls and broke when the new content shifted them. They now set up what they test (a pinned location, proof supplied at the proof gate, a cleared pending event).

## Not done yet
- Clubs and rivals exist from the earlier academy code, but there are no new club events or academy rivals tied to faculty.
- The simulator bots don't attend lectures, seek mentors or take leave.
