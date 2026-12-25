# S3 "Your Interests": report

Opening-test lives only; spec `docs/S3_SPEC.md`. Save version 12 (additive lazy state only).

## What changed
- Eight practice interests, each a first and a further scene with a decision about how to go about it, offered only once its condition has happened. One two-hour practice a day, paid through the S1 reward ledger (no second system).
- Recognition at the third and tenth session with a person; an optional focus that can be taken up again at any later session.
- Character page, Learning tab: "Your interests" (stage names and the focus).

## Independent audit (Opus, read-only)
No blocker; two major and seven minor. All addressed:
1. The page hid an interest (and the chosen focus) tried after the season's practice total was spent. Listing now follows shared sessions and the focus.
2. The teacher's Quiet attention scene spoke of the awakening, which the child may not have told. Line made neutral.
3. "Evening" observance offered in the morning: renamed to the lamp observance, no time of day in the wording.
4. Lines recalling a choice that may not have been made: reworded.
5. Older saves listed lesson credit as interests: fixed with 1 (tested against the S2-era fixtures).
6. A rounding error could show the stage below: fixed in the view.
7. The focus could not be re-chosen after the tenth session: added "This is my thing now" (from the third session, no time or reward).
8. Test gaps: added (four adults' offers, fixtures, rounding, refocus, dead speaker, age 16); removed a browser check that could not fail.
9. The "further work" rule is now one function.

## Changed test
`people.test.ts`: after an adult's shared activity the talk now has four choices, not three, because a practice offer replaces the one-off offer. The assertion now also checks the one-off offer is gone.

## Limits
Balance of practice over a long childhood is measured in the integrated audit (S6). The sticks, herbs, animals, ironwork and bounds offers are covered by engine tests, not by the browser script (which covers study, the observance, recognition and the Character page). No physical device was used.
