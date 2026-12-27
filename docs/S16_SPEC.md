# S16: professional relationships, patronage and competition (D47)

Opening-test lives only. Builds on `src/systems/career` (standing, work, remembered people) and existing NPCs, relations, scenes and seeded streams. Save version 13: optional fields in `s.sys.career`.

## Rules
- **Clients** are remembered only when work was done or failed for them (cap 8, as now): finished, superb, given up, failed. A good client may return with harder, better-paid work, or send somebody. A client let down stops asking.
- **Connections** come only from shared history (work done, study together, being taught), never from talk alone. With enough regard, a connection can make an **introduction**: work offered one standing step early, never the most demanding (difficulty 4 and up). The work still has to be done. Each contact can be drawn on once in eight seasons.
- **Patronage** (optional, one at a time): a good client of means offers a sum each season for first call on the hero's work. Their asks come now and then; while one waits more than a year the sum stops, with no other penalty. Declining twice, or saying so, ends it. No deadlines, no failure state.
- **Rivals:** at most one per craft, made (own seeded stream) once the hero is trusted in it. A persistent person with a skill and an ambition of their own that grow slowly and never follow the hero's numbers. Shared work and disagreements offer: compete (a real check against their skill), work together, share what you know, or walk away. Regard moves between hostility and friendship and can recover.
- **Kept apart:** proficiency (track rank), talent (hidden), reputation (standing), connections (people). The Standing page shows reputation and people only.

## Distinct content
- Smiths: returning clients, a showing of work against a rival, a supplier's price, a colleague's workshop.
- Tamers: a breeder, an owner referred by an owner, a disagreement over handling, a joint expedition.
- Scholars: publishing, a disputed finding that must be defended, access to an archive, a sponsored question.

## Acceptance criteria
1. Each of the three crafts has at least four relationship scenes that differ in what the hero does, not only in wording.
2. A connection opens work and never completes it; no relationship can be raised by repeating talk to get work.
3. Patronage can be accepted, ignored, and ended; ignoring it never causes a game over or a removed option elsewhere.
4. A rival's skill is the same whatever the hero does; rivalry never begins without the hero being trusted in that craft, and can be declined.
5. Deceased or departed people end their part cleanly; successors start with no clients, patron or rival.
6. Strong, weak and absent networks differ measurably in work offered over matched seeds.
7. Ordinary lives, older saves, reload and unrelated random draws unchanged; browser check of each new visible control.

## As built (after the architect review and the audit)
- The offer chance rises from 50% to 75% of eligible seasons when the hero has a usable contact.
- A connection is a well-served client (two good jobs, or one and regard 20+) or a classmate with regard 25+ once the year has parted; a soured one does not count. Nobody introduces themselves.
- Past good clients pay about 10% more for further work.
- Patronage: the sum is 6 + 2 × standing. It pauses, and says why, while their work has waited more than four seasons, while the last thing done for them went wrong, or after 16 seasons with nothing to ask. Letting them down or ignoring an ask counts once; twice ends it.
- A rival's skill is its own (base 1-2, cap up to 4, one step each 16 seasons). Their regard is private and never feeds the game's feuds. Marks from scenes need rank 2, are never harder than rank + 1, and share the routine-work limit on standing (4 points in all), so scenes can get a name noticed and no further.
- Scenes: fifteen, at most one every four seasons and never in a season that brought work. A supplier and an expedition scene are included; neither needs new systems.
- A repeatable research question (`q_boundary_again`) was added so a scholar's patron has something to ask.
- Not built: teachers as connections (the game records that someone was taught, not by whom).
