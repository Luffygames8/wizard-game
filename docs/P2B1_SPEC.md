# P2B-1 "The Orchard Investigation": specification (owner-authorised)

Scope: a small optional investigation for opening-test lives: the teacher hands over a classroom copy of a cave painting, one orchard map reached from Millbrook, three things to look at, and a report back that is remembered. **Not in scope:** P2B-2, combat, hazards, new artwork, Millbrook rebuild, broader education, academy recruitment, succession, a general investigation or evidence engine, `SAVE_VERSION` (stays 12).

## Acceptance criteria (written before the code)
1. A hero who accepted the orchard question receives the copy by talking with the teacher (one choice; "not just yet" costs nothing). A hero who declined or postponed can accept through the existing question and then receive it. The copy is a flag and a description: no item, no inventory entry. The teacher does not say what it means.
2. The orchard is reached from Millbrook through a gate west of the inn path: no travel action, no game time, no confirmation, at any hour. The same gate leads back. D-pad, tap-to-walk, tap-to-interact and the A button all work. It holds no people, enemies or chance events.
3. Three points of interest: the road's end among the trees; worn steps going down from the road; a forked rock. Each is a short look with no menu. The rock is recognised as the one in the painting only when the hero holds the copy while looking.
4. The writing keeps apart what is seen, what the old painting shows, and what might be inferred. No scene states what the place was.
5. Sights can be looked at in any order, again, and on any day, before or after accepting. Looking records only that the hero saw it; no money, XP, relationship, time or random draw.
6. Reporting to the teacher offers only conclusions the recorded sights support: the landing (steps and the recognised rock), another destination (the road's end), not certain, and keep looking. With nothing seen there is no conclusion, only a gentle nudge. The road being a landing is never declared proven: what happened to the water stays open.
7. The teacher answers the reasoning given, remembers the last report, and lets the hero change it later at no cost. The first report gives the teacher relationship +1 once; nothing else is ever rewarded.
8. After a report, the teacher says one private word after the next lesson, once. Nobody else learns anything, and no disclosure of the awakening is needed at any stage.
9. Nothing has a deadline, expires or is required. Lesson rules, permissions, relationships, knowledge, household support and a zero wallet behave as before.
10. Ordinary lives: the orchard can be walked into and the three things read like a sign; no state, action, menu entry or random draw changes.
11. Every `opening:story` choice resolves to exactly one outcome; content that offers two eligible outcomes fails loudly instead of dropping one.
12. P1, P1B, P2A-1 and P2A-2 opening saves load and continue; pending conversations, partly explored orchards, saves inside the orchard, completed reports and later lessons reload to the same state.
13. Portrait and landscape: gate, sights, teacher and the way out are reachable by touch and not covered by controls.

## Deferred to P2B-2 (decision recorded)
A mention **in front of the class** would mean deciding who hears it and what classmates then know: a new knowledge rule, not a line of dialogue. P2B-1 keeps the report and the private acknowledgement as state (`orchard:report`, `orchard:ack`); P2B-2 can ask permission and add the class mention.
