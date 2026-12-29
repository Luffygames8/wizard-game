# QA handoff

## 2026-12-29: round after ChatGPT's review (#2, #3)
Tested `f092278` (private build) and `claude/world-development` at `c2ed308`. All by automated touch on an emulated phone in Chromium,
390x664 and 664x390. No physical device. WebKit is not installed here; the CI "Game review" run passed it on `8ed0990`, but that run opens
only the art test map, so **no play was checked in WebKit**. `scripts/verify.mjs` was not rerun in this round.

### Passed
- Season carryover: a job held one to four seasons still finishes, pays once and survives reload.
- Adult Start menu entries: nothing off screen with no way to scroll to it, portrait and landscape.
- Rotating during a townsperson's menu and a job scene keeps the scene and it can still be finished.
- Den chapters to the end, one route portrait and one landscape.
- `c2ed308`: the finished-job row names nobody. Mill race: move (grown), clear (grown and child), holt (child, first visit only), with reload.

### Findings
1. `f092278`: after a finished job held across a season, the row named the next job and an unrelated person. Fixed in `c2ed308`.
2. `f092278`, open: "Let the season pass" leaves the clock at 00:00. "Walk to Odo Brakes" then walks about 13 s to an empty stall with no word
   why. Every one of four cycles. The same hour means the mill race `lead` (needs Odo up, 06:00-22:00) is not set right after planning.
3. `f092278`, open: a child's Opportunities rows had no "Walk to" button in any of four cycles.
4. Low: a done mill race row reads "Done / Done".
5. Not tried: holt return visit; a child passing seasons under plan in the holt route (my driver did not advance the season).

### Baseline, mixed plan-and-go-out (rerun after the outing and its path are integrated)
- New life to the first choice (teacher): 9 taps, two automatic walks of about 20 s in all.
- Grown, plan one season, follow the first "Walk to" lead, four times: 2 taps to plan; every lead found nobody at 00:00; after waiting for
  day, 8 more taps to the first choice (the bench walk and tap are extra). The four choices were all parcel-round errands. Relationship
  changes over four seasons: +1 Odo, +1 Hollis; two other ties fell by 4 and 6.
- Child, same loop: no one-tap lead, so no choice was reached by following the list.
