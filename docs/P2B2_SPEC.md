# P2B-2 "In front of the class" (smallest form): specification (owner-authorised)

Scope, as recommended at the end of P2B-1 and authorised: (1) a save waiting on a scene the game no longer has still loads and stays playable; (2) the teacher asks whether the orchard finding may be mentioned to the class, and only those who hear it know it. **Not in scope:** combat, new artwork, Millbrook rebuild, broader education, recruitment, succession, a general rumour or knowledge engine, `SAVE_VERSION` (stays 12).

## Acceptance criteria (written before the code)
1. A save whose open scene (waiting or showing its result) names an event that no longer exists loads with that scene dropped and everything else unchanged. A save with a known scene loads exactly as before. Committed on its own, first, so a rollback of part 2 to that commit is safe.
2. After the private word (`orchard:ack`), at the end of a later lesson the teacher asks once: may it be mentioned to the class, with the hero's part known; without saying who; or not at all. A fourth answer puts it off and the question returns after another lesson. "No" is final and nothing is lost by it.
3. Nothing is asked if the report was "I want to look further" (there is nothing to mention), and nothing is mentioned while it is.
4. With leave, the teacher speaks of it at the end of a later lesson that ends while classmates are in the room (before 14:00), once. The words follow the hero's **latest** report and present it as a thought, never as established fact. Without a name, the hero is not identified.
5. Only the classmates in the room when it is said hear it (their ids are recorded). The guardian, townsfolk and absent classmates learn nothing; the awakening is never mentioned.
6. A classmate who heard it brings it up in their next ordinary talk with the hero, once; a named mention and an unnamed one read differently. The permission-to-tell conversation with the witness comes first and is not replaced.
7. No money, XP, relationship, time or random draw from any of this. Lesson rules, household support and ordinary lives are unchanged. A successor with inherited flags is asked nothing and hears nothing.
8. P2B-1 and earlier opening saves load and continue; each new scene survives a reload.
9. Portrait and landscape: every choice is reachable by touch.

## Decisions made (routine, open to the owner's change)
- What classmates know afterwards is only what was said aloud: the finding, and the hero's part if named.
- The question is separate from the private word, so saves already past that word are asked too.

## As built
Flags: `orchard:class` (`named`, `unnamed`, `no`), `orchard:heard` (ids of the classmates who were there), `orchard:chat:<id>`. New scenes in `orchard.content.ts`: `o_ask_class`, six `o_class_<named|unnamed>_<report>`, `o_mate_named`, `o_mate_unnamed`. The unknown-scene guard is `dropUnknownPending` in `src/core/save.ts`, committed first (`f218341`).

## Known limits
- Lessons take three hours, so only one begun before 11:00 ends with the class still in; someone who always studies later never hears the mention. The teacher's only hint is "one of these mornings".
- A witness still waiting for an answer about the awakening asks that first and keeps asking until answered.
- **Rollback:** go back no further than `f218341`; earlier builds cannot load a save with one of the new scenes open.

## Audit
Independent Opus audit: no blocker or major, no code defect; five minor test and documentation gaps, all closed.

## Verification
Typecheck, unit tests, build, skills and assets checks, terrain hashes, `spatial-smoke`, `touch-verify`, `opening-verify`, `morning-verify`, `orchard-verify` (129 checks, portrait and landscape, named and unnamed). Emulated devices only.
