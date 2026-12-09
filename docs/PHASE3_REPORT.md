# Phase 3 progress report: discipline progression

## Done
- **No rank above the first by XP alone** (`core/progress.ts`). When XP reaches a threshold for rank 2 or higher, the track waits for proof (`gate: 'proof'`), unless the system already requires a breakthrough trial there (`gate: 'trial'`, unchanged).
  - Proof comes from XP earned through accomplishment sources (`PROOF_SOURCES`): real combat, arena fights, contracts, commissions, unique works, masterpieces, mentor, trainer or master training, examinations, discoveries, taming, hatching, evolutions, miracles, pilgrimages, cleared dungeons and treatises.
  - It also comes from `recordAccomplishment()`. One proof can be banked ahead of time.
  - Study, practice, drills, routine brewing, care and books never prove a rank on their own.
- **Cross-training is a cost, not a ceiling**:
  - any track can reach the top rank
  - outside the profession, XP needed is ×1.5
  - beyond the old cross-training cap, a further ×2
  - the `crossTrain` effect still moves where that extra cost begins
- **No class locks**: blacksmith, alchemist and tamer benefits (forge actions, toxicity tolerance, exact taming odds) now also come from earned rank 3+, not only from the profession.
- **Talent and affinity** speed every XP gain (`learningMult`): seven-level talent ×1–2.4, and affinity up to +50% for the matching school.
- **Shared study model** (`systems/study`):
  - the `study` action takes a session (3 h), a day or a week on any open discipline, or opens alchemy, smithing, martial, exploration or research
  - diminishing returns within a session, per day and across consecutive days
  - scaled by mastery, a teacher (a close NPC at this location), facilities (library or academy, plus forge, apothecary or arena by discipline), fatigue (stamina) and focus (sanity)
  - capped per season, rising with rank
- **Examinations**: `take_examination` (1 day) for a rank waiting on proof. It needs a teacher here or an academy, library or guild; the check is against DC 10 + 2 × rank. Passing proves the rank and is recorded in the education record.
- **New disciplines**:
  - **Exploration**: Novice Explorer to Legendary Explorer. Trained by travel and exploring; discovering new places proves it.
  - **Research**: Student to Sage. Trained by study and `write_treatise` (two weeks, needs a library or academy; a sound treatise proves the rank). Research study also feeds your strongest other discipline at 25%.
- **Tests**: 6 new in `systems/study/study.test.ts`:
  - longer study helps, with diminishing returns
  - mastery slows study and a teacher speeds it
  - no rank above the first by XP alone in every power system
  - a Master researcher who is untrained in smithing
  - an Ordinary-talent character reaches rank 4 by persistence, more slowly than a Gifted one
  - exploration trains through journeys

  7 older tests asserted XP-only rank-ups or cross-training ceilings and were updated to the new rules. 453/453 pass; typecheck and build pass.
- **Simulator** (sensible_wizard, 12 runs from birth): 25% wins, no crashes. Bots earn proof through combat, contracts and training; they do not use study or examinations yet.

## Not done yet
- Teaching history, languages and beast knowledge as separate study subjects. Disciplines that need a teacher quality beyond "a close NPC here" wait for named faculty in Phase 4.
- Higher ranks unlocking mentors, facilities and contracts beyond what each system already gates by rank.
- Teaching the simulator bots to study and sit examinations.
