# S14: Life after the academy (D45)

## Done means (what a player sees)
1. After leaving the Ossuary (degree, dismissal or withdrawal) the people of their year and the faculty stay people: they can be written to, they write, ask for help, compete, disagree and recommend, according to regard, rivalry and what they saw. Some do well, some struggle, some move, some die; none is friendly or successful by default.
2. Degree, rank, path and learned techniques open real things: introductions, specialist contracts, research and teaching, records and expeditions.
3. Every one of the fourteen techniques has at least one use after school that changes what can be done, not only a number.
4. A character who never studied there has their own routes to comparable work through demonstrated mastery, and some that students do not.
5. Some consequences arrive years later. Nothing expires into a penalty; no countdown; at most about two such events a year; ignoring one is allowed.
6. A successor meets the family's history, never the predecessor's memories or qualifications.
7. Ordinary lives that never touch the Ossuary and are not eligible for an experience are unchanged; old saves load; save version stays 13; state is additive.

## Design
- **New content type `aftermath`** (data, zod): `{ id, event, when: Cond, years?: [min, max] since leaving, person?: student slot, weight?, repeat?: false }`. Events are ordinary events, so choices, checks, effects, scheduled follow-ups and contracts work as they do elsewhere.
- **`systems/institutions/alumni.ts`**: a season hook queues at most one eligible experience, with a gap of at least two seasons, only when nothing is pending or queued and the hero is not a student in term. The choice uses a derived RNG stream; the main stream is untouched, so lives with nothing eligible are identical.
- **The anchor** ("since leaving") is the academy education record's end turn; for those who never studied, adulthood (16).
- **Conditions**: `alumnus: { how?: 'degree'|'expelled'|'withdrew'|'any', rank?, path? }`, `neverSchooled`, `familySchooled`, and the existing `craft`, `campusRel`, `campusEdge`, `school`, `flag`.
- **What becomes of classmates**: a `fortune` per slot (`rising | steady | struggling`), drawn once from a derived stream when the year disperses, biased by the regard between students and nothing about the hero’s merit. It gates scenes and changes the line on the Year page. Rare departures (moved away) and deaths follow the world's existing NPC ageing only; S14 adds no killing.
- **Correspondence**: action `alumni_write { slot }`, once a year per person, small regard up to the routine cap, may bring a reply.
- **Techniques and qualifications in contracts**: capabilities `{ craft }` and `{ degree }` beside the existing ones, so contracts and checks offer them as one way among others (school ranks and attributes remain ways).
- **Content**: about 30 adult experiences and 8 specialist contracts, the Ossuary's year first. Each classmate has at least two (early and late), with variants by regard or rivalry. Faculty: recommendation, invitation to lecture, a disagreement. Self-taught and mentor-trained: at least five of their own. Dismissed or withdrawn: at least three. Successor: at least two.

## Not in scope
A second campus, combat changes, art, romance/marriage/children, succession redesign, a general NPC life simulation.

## Verification
Unit tests per route (honours, pass, expelled, withdrew, self-taught, mentor-trained, friendships, rivalry, unrelated profession, successor), pacing, determinism and reload, dead classmates, old saves; a simulator comparing adult lives; browser check of an experience, a letter and a technique contract in both orientations; independent audit.

## Architect decisions (binding for implementation)
1. One delivery path: the five S13 `after` scenes move into `aftermath` (same event ids); campus loses `after`. An entry is met if in the new record or in `C.seen`.
2. Season hook at order 970 (after scheduled events, ageing and NPC ageing) calls `startEvent(id, npcId)` directly, only when active, nothing pending or queued, no victory choice, no enrolment anywhere, age 16+, an opening life already marked grown, and world mode.
3. At least two seasons between experiences, then an even derived roll (about 1.3 a year).
4. Consequences use an `aftermark {id}` effect and `since: {mark, seasons}` on entries, never `schedule`, flags or event `once` (a successor would inherit them).
5. Regard is snapshotted when the year disperses (`parted`); late scenes use `campusParted`.
6. Specialist contracts are `byOffer: true`: never in the seasonal board pool, only offered.
7. A successor who was a classmate: that slot is given to a newcomer.
State: `sys.institutions.after = {v:1, last?, met, marks, parted?, fate?, wrote?}`, created only on writing. Old saves with the year already dispersed get `parted`/`fate` from a stream keyed on the leaving turn. Pre-S13 graduates get only entries that need no classmate.
Conditions `alumnus {academy?, how?, rank?, path?}` (reads records, never flags; degree > expelled > withdrew), `neverSchooled`, `familySchooled`. Capabilities `{craft}` (bonus 3) and `{degree, minRank}` (1/2/3), always beside another route. No `chance` in entry or event conditions; people bound by slot or fixed id. Each entry once a life; gold no more than an ordinary contract. Self-taught entries require real mastery.
8. (After audit) Regard is taken on the day the hero leaves, not when the year disperses; fate is still drawn when it disperses.
