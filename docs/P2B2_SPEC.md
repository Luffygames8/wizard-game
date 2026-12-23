# P2B-2 "In front of the class" (smallest form): specification (owner-authorised)

Scope, as recommended at the end of P2B-1 and authorised: (1) a save waiting on a scene the game no longer has still loads and stays playable; (2) the teacher asks whether the orchard finding may be mentioned to the class, and only those who hear it know it. **Not in scope:** combat, new artwork, Millbrook rebuild, broader education, recruitment, succession, a general rumour or knowledge engine, `SAVE_VERSION` (stays 12).

## Acceptance criteria (written before the code)
1. A save whose open scene (waiting or showing its result) names an event that no longer exists loads with that scene dropped and everything else unchanged. A save with a known scene loads exactly as before. Committed on its own, first, so a rollback of part 2 to that commit is safe.
2. After the private word (`orchard:ack`), at the end of a later lesson the teacher asks once: may it be mentioned to the class, with the hero's part known; without saying who; or not at all. A fourth answer puts it off and the question returns after another lesson. "No" is final and nothing is lost by it.
3. Nothing is asked if the report was "I want to look further" (there is nothing to mention), and nothing is mentioned while it is.
4. With leave, the teacher speaks of it at the next lesson that begins while classmates are in the room (amended by the closeout below), once, presented as a thought and never as established fact. Without a name, the hero is not identified.
5. Only the classmates in the room when it is said hear it (their ids are recorded). The guardian, townsfolk and absent classmates learn nothing; the awakening is never mentioned.
6. A classmate who heard it brings it up in their next ordinary talk with the hero, once; a named mention and an unnamed one read differently. The permission-to-tell conversation with the witness comes first and is not replaced.
7. No money, XP, relationship, time or random draw from any of this. Lesson rules, household support and ordinary lives are unchanged. A successor with inherited flags is asked nothing and hears nothing.
8. P2B-1 and earlier opening saves load and continue; each new scene survives a reload.
9. Portrait and landscape: every choice is reachable by touch.

## Decisions made (routine, open to the owner's change)
- What classmates know afterwards is only what was said aloud: the finding, and the hero's part if named.
- The question is separate from the private word, so saves already past that word are asked too.

## As built (with the closeout)
Flags: `orchard:class` (`named`, `unnamed`, `no`), `orchard:class:for` (the conclusion that leave was given for), `orchard:heard` (ids of the classmates who were there), `orchard:chat:<id>`. Scenes in `orchard.content.ts`: `o_ask_class_<report>` (and the earlier `o_ask_class`, kept only for saves with it open), `o_leave_<report>`, `o_class_<named|unnamed>_<report>`, `o_mate_named`, `o_mate_unnamed`. The unknown-scene guard is `dropUnknownPending` in `src/core/save.ts`. The one core addition is the hour an action began (`actionInFlight().began`, never saved).

## Known limits
- The mention opens after the lesson's three hours have passed and is told looking back ("before today's lesson began"), so the room behind it can already be empty.
- A lesson begun before 08:00 or from 14:00 does not qualify, so someone who always studies then never hears the mention.
- A witness still waiting for an answer about the awakening asks that first and keeps asking until answered.
- Withdrawal, like "no", is final.
- A mention made before the closeout has no recorded conclusion; who heard it is kept.
- Save transfer: whether the viewer on a real iPhone lets the Copy button write the clipboard has not been tried. If it does not, select the text by hand. A cut-off paste is refused.
- **Rollback:** go back no further than `a507c20`; earlier builds cannot load a save with one of the closeout scenes open.

## Audit
Independent Opus audit: no blocker or major, no code defect; five minor test and documentation gaps, all closed.

## Verification
Typecheck, unit tests, build, skills and assets checks, terrain hashes, `spatial-smoke`, `touch-verify`, `opening-verify`, `morning-verify`, `orchard-verify` (129 checks, portrait and landscape, named and unnamed). Emulated devices only.

# Closeout (owner-authorised after the successful iPhone playtest)

## Acceptance criteria (written before the code)
1. **Timing.** The mention happens for a lesson that *begins* while classmates are in the room (08:00 to 13:59), whenever it ends; a lesson beginning at 14:00 (or before 08:00) does not qualify. Those present at the start are the ones who hear it. The scene is told as happening as the class settled, before the lesson. Private word, question order, lesson length and daily limit are unchanged.
2. **Permission is for one conclusion.** The question names the conclusion. If the hero's conclusion changes before it is shared, the permission is gone and the teacher asks again. Talking to the teacher while permission is waiting lets the hero confirm, withdraw it (nothing is said; final, like "no"), or reopen their answer (which cancels the permission).
3. **What was said stays said.** After the mention, later changes of mind change nothing the classmates know. No awakening information; no rumour system.
4. **Existing saves.** P2B-2 saves load; an open question or mention finishes; a permission given without a named conclusion is asked for again; a mention already made is kept.
5. **Save transfer.** On the hosted build, Export offers text that can be copied (with a manual way if the viewer refuses) and pasted into Import; no button claims a download that did not happen. Save version and format unchanged.

Closeout audit (independent Opus): no blocker or major; one minor defect (a "copied" message carried to another slot's export) and two test gaps, fixed, with the documentation brought up to date.
