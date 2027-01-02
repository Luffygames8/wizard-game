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

## Villagers told apart (QA finding)
Stand-ins now differ in hair, clothes and build (`art/villagers.ts`): the four named people have set looks and grown-ups are taller.
World added `young` to `ViewNpc` (`250ee8a`); integrate it with `4c98a0f` so parents and guardians are drawn grown. Art needs no further change.

## Waiting
Villager and interior sheets (briefs 1 and 2 in `docs/ART_BACKLOG.md`).

## Experiment: 96x144 idle characters — do NOT integrate yet
The owner asked to see findings before permanent integration. Off unless the URL asks (`src/ui/world/art/trial96.ts`).
- `?hd=1` (cheaper): the world canvas is unchanged; characters go on a second canvas at device resolution, and whatever stands in front of them is
  rubbed out of it. `?hd=full` (first method, kept for comparison): the whole picture at device resolution.
- Day screenshots of the two methods are pixel-identical at 1x, 2x, 3x. At night lamplight on characters is approximated.
- Headless software rendering, average of both orientations, frames a second (today / cheaper / first): full speed 60/60/60; 4x CPU slowdown
  about 60/58/34; 6x about 57/44/22. No real phone or GPU was tested.
- Memory at 3x: the character canvas is about 9 MB on top of the 1 MB world canvas, so it saves time and not memory.
- Only south-facing idle exists. The brief for the other frames is Brief 1b in `docs/ART_BACKLOG.md`.
