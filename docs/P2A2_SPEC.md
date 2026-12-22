# P2A-2 "The Schoolroom": specification (owner-authorised)

Scope: a small schoolroom in Millbrook using existing tiles and placeholders, its entrance and sign, the teacher and classmates moved into it on a schedule, the existing free lesson started from the hero's seat, and reward-free classmate talk. **Not in scope:** P2B (orchard investigation), combat, new artwork, broader education or academy work, Millbrook reconstruction, succession, `SAVE_VERSION` (stays 12).

## Owner decisions
The lesson starts only at the hero's seat (no Start-menu shortcut for opening lives) and is enforced in gameplay logic. Teacher 06:00-20:00; classmates 08:00-14:00; individual instruction outside class hours while the teacher is present; a lesson started before 20:00 completes with its story step. The building is open at all hours and visible to all lives; ordinary lives keep their mechanics and get no prompt at the seat. Conversations are private; no overhearing or rumour system. The guardian stays outdoors.

## Acceptance criteria (written before the code)
1. The door at Millbrook (13,5) is reachable from the spawn by D-pad and tap; entering and leaving work at any hour and take no game time. A sign names the schoolroom.
2. Teacher inside from 06:00 to 20:00 after the awakening; living, in-town classmates inside from 08:00 to 14:00; outside class hours only the witness stands outdoors (as before). No person is drawn twice, on any map, at any hour, and identities and saved state are those of P2A-1.
3. The lesson (`child_lessons`) is refused by the engine for an opening life unless: the hero is in the schoolroom next to their seat, the time is 06:00-19:59, the teacher is alive, in town and has been met, and today's lesson is not taken. It stays free, three hours, with the same reward, then the same orchard question once.
4. 05:59 and 20:00 are refused, 06:00 and 19:59 accepted; lessons crossing 14:00 and 20:00 complete with the story step.
5. Disclosure, permission, orchard answers, knowledge and relationships are unchanged. Being nearby teaches nobody anything.
6. Classmates have distinct lines (by existing personality and circumstances, chosen without randomness); talking gives no money, XP or relationship change and reveals nothing.
7. Leaving without a lesson costs nothing; returning after today's lesson says it has been taken.
8. P1, P1B and P2A-1 saves load and continue, before and after the first lesson; a lesson taken today stays taken. Saving inside the room or around a schedule change reloads to the same state.
9. Nobody can be stranded or overlapped when people appear or vanish: from every free tile the door stays reachable.
10. Zero wallet can do everything; household living-cost protection is unchanged.
11. Ordinary lives: same rules, actions, progression and random streams; the only difference is the new building.
12. Portrait and landscape: door, seat and every person are reachable by touch and controls do not cover what is needed.

## Consequence recorded
Before the awakening there is no teacher, so the free lesson is no longer available on the final evening (P1 allowed it anywhere). This follows from "teacher requirement".

## Risks
Classmates blocking an aisle, the seat or the door; appearing under the hero at 08:00; midnight inside the school (indoors, so the ceremony is missed; standing at the door is within range of the paving); old saves; rollback from a save made inside the room; controls over the exit.

## Audit corrections (independent Opus audit: no blocker, one major, six minor)
- **Major:** choosing a reply in an opening scene advanced the run's random stream. Authored `opening:story` scenes now resolve their single outcome without a draw (`src/core/events.ts`), and the test asserts it.
- The seat's refusal now says which thing is wrong (no teacher yet, no teacher any more, outside hours, not met).
- Older morning saves get their teacher on walking into the schoolroom (a map-arrival hook), not only after an action.
- Classmate and witness lines no longer mention a place or a lesson they did not see; the sign says only "SCHOOLROOM"; the rollback test takes a lesson again.

## Replaced tests (coverage kept)
| Before | Now |
|---|---|
| awakening T10/K: lesson on the final evening | refused there; three-hour lesson and daily limit checked at the seat after the awakening |
| awakening M1 farm test, lessonDay reload | same checks, taken at the seat (M1 now requires exactly 30 lessons) |
| awakening T12 rollback | waits, and takes a lesson in the after-awakening case |
| morning: "three people outdoors" | guardian and witness outdoors, teacher in the room |
| morning: "outdoors only from six to twenty" | school.test boundary table for teacher, classmates, witness and guardian |
| morning: replacement witness says nothing | says only ordinary classmate talk |
| household closeout lesson | taken at the seat |
| morning-verify menu lesson | door, seat and people by tap and D-pad; screenshots in `art/screens/p2a2/` |
