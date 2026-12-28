# Art handoff

## Done since 881dcc7 (integrated)
- Lamps and windows glow as it gets dark, with a small light on the hero; butterflies by day, fireflies by night (off with reduced motion).
- Bridge: deck surface, no reeds growing through it, ripples; ripples under the mill wheel.
- Flagstones before doors, flower beds along house fronts, and single props chosen by what they stand beside (more of the approved sprites used).
- Vertical fences are posts (the side-on sprite read as ladders).

## Checks
`npm run typecheck`, `npm test` (1,709), `npm run build`, `npm run assets:check`, lane check: pass. World art tests also pass with the map from
world `167b868`, and day and night screenshots were taken of it (headless Chromium, iPhone profile, not a phone).
`scripts/spatial-smoke.mjs`: 219/220. "idle redraw rate is low" read 13 fps against a limit of 12.

## For quality
That idle check samples 600 ms after opening. Without this change the same probe also read 11-14 fps at 600 ms and 7-9 fps from 1.8 s on,
so it measures start-up. Sampling later would fix it.

## Waiting
Villager and interior sheets (briefs 1 and 2 in `docs/ART_BACKLOG.md`).
