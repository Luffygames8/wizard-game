# S7 "Sixteen" (opening-test lives only)

First milestone of the second phase (owner authorisation 2026-12-25; design handoff, issue #2 comment 8073345588). Written before the code. Save version 12 (flags `grown:*`).

## What the player sees
- Once, at the first action after turning sixteen with nothing else waiting, a scene marks it: the guardian if they are in town, otherwise the hero alone. The log records
  what childhood held (interests pursued, people close).
- The family purse set aside at birth is handed over then. From then on the household no longer pays living costs (the season lived at fifteen is still covered).
- Child routines end together: lessons, chores, play, wandering, classmates' afternoons, the week plan and small moments. History, memories and relationships stay.
- A calling is **not** required. "Come of age" stays in the menu for whenever the player wants one; without it the hero lives as a grown person with no calling and may
  use the ordinary adult actions.

## Acceptance
1. The scene appears exactly once, never over a pending or queued scene, and survives save and reload.
2. A week plan that crosses the birthday stops, keeps what was done, and the scene follows.
3. A save already past sixteen gets the same transition on its next action.
4. A grown hero with no calling can use every action offered without an error, and no child routine is offered.
5. Ordinary (non-opening) lives are unchanged, including their profession choice at sixteen.

**Provisional (owner may revisit):** no forced calling and no new adult content at sixteen; the full ordinary adult action set opens at once.
