# World Engine Foundation and Mobile Refinement: report

Branch `claude/spatial-prototype`; stable untouched; nothing merged. Scope: engine and tooling only; no new artwork, no story, no save or balance change, Millbrook not rebuilt.

## 1. World and collision integrity (done earlier, verified again)
Bridge: a one-row crossing at row 11 (x22-24), sprite lifted by 13 px, row 12 water, a walkable-surface band per sprite (`ArtMap.surfaces`) with a test that the hero's feet sit on the deck. Developer overlay `?debug=collision` (and `window.__arcane.overlay(bool)`) draws solid tiles, hero footprint and tile, NPC tiles, door and interaction regions, tap targets and the walkable bands; screenshots in `art/screens/world_engine/overlay/`.

### Depth, foot-position, entrance, fence and bank audit
`src/ui/world/art/depthAudit.ts` (test `depth.test.ts`) takes every solid sprite of `millbrook_mill` and every walkable tile within four tiles, derives the hero's draw order from the real sort keys (`rowKey`, equal keys draw the actor last) and compares it with the geometric rule, and measures the overlap of the two sprite rectangles (hero 32x48, feet at tile bottom minus 3 px).
Result over 5,799 hero positions: **0 wrong orders** (south 2,604 tiles, north 2,698, level with the base row 449, beside the upper rows 48). 202 south and 211 north positions overlap the sprite rectangle (worst 576 and 1,536 px of 1,536) and are drawn correctly: in front when south, behind when north. Beside the upper rows (48 tiles) nothing overlaps, so an overhanging roof never covers a hero standing in the open. Entrances: the door tile is the walkable tile in front of the base row, so the hero walking in is drawn in front of the door; the cottage door is registered as an unsupported target. Fences and banks are collision-only (tests: no invisible walls, nothing walkable under a building). Limits: it covers the one art map that exists; moving NPCs use the same key and were not audited separately; it checks ordering, not pixel registration of artwork shadows.

## 2. Touch interaction
`touch-verify.mjs`: **78/78** (portrait and landscape, real touch events): taps on people, doors, stall and goods, bench, sign, the unsupported cottage door (walks to the front and says so), D-pad held movement, gaps in the pad pass through to the world, bridge traversal.

## 3. Mobile camera and landscape
Rule 8 (landscape minimum 8 tiles, capped to the device's portrait scale), compact 46 px controls at heights up to 340 px. Before/after sheets (left old state `a7be4f0`, right now): `art/screens/world_engine/before_after/sheet_<viewport>-<place>.png` for portrait 390x664 (viewer-like portrait), the Claude artifact viewer's landscape frame 750x290 and a phone browser 844x340, at spawn, bridge and stall. The earlier landscape rule comparisons are in `art/screens/world_engine/landscape/`. The artifact viewer and the game are distinguished throughout: the viewer's frame (about 750x290 css px usable of an 844x390 phone) is a simulated size, measured from the owner's screenshot, not verified on a device.

## 4. Reusable world construction
`src/ui/world/mapkit.ts` (tests `mapkit.test.ts`, 9): disc, **continuous ring road** (thin rings are widened so a 4-connected walker never meets a diagonal gap; tested for radii 3-14, widths 1-3), roads, modular **building footprints** with a door tile, flood-fill reachability, and `validate()` reporting blocked spawn, blocked or unreachable doors, a broken or split ring, unreachable islands and overlapping footprints. `plazaTown()` assembles a circular plaza with a ring road, four spokes and houses; it validates clean from 40x32 to 200x160 tiles and every kind of damage is caught by a test. Render: `art/screens/world_engine/mapkit/plaza_town.png` (`node scripts/mapkit-shot.mjs`).
**Finding for decision (architectural, not implemented):** the ground map is a grid of tile characters, so a disc of radius 5 renders as a rounded cross and the ring as a rounded square (see the screenshot). The owner-approved *true circle* needs a terrain shape primitive in the SDF baker (`ground.ts`), for example a list of analytic circles and rings on the `ArtMap` that the baker blends with the tile grid. That is a change to the renderer's baking contract and cache keys, so it is proposed here and **not built**. Until then, large radii (8 or more) hide the stepping and the kit is useful for layout and reachability.

## 5. Artwork integrity
Done in the tooling work: `npm run assets:check` (source lock, atlases, overlay audit, exact known issues, stale exceptions), T5 validated, wg_2-4 loss reproduced, candidates and comparisons in `art/candidates/` (not applied), the magenta contamination reconciled (19 of 20 keyed ground decals), the decal anchor convention documented. See `docs/TOOLING_EVALUATION.md`.

## 6. Performance and technical debt (`scripts/world-measure.mjs`, `art/manifests/world_measure.json`; headless Chromium, real worker, real canvases)
Map size scaling (portrait 390x664 view, 240-frame diagonal walk, 48-chunk cap):
| map | props | chunks | view ready | peak live chunks | chunk MB | JS heap delta MB | draw p95 ms |
|---|---|---|---|---|---|---|---|
| 40x40 | 11 | 25 | 497 ms | 25 | 11.3 | 25.4 | 0.3 |
| 80x80 | 63 | 100 | 431 | 48 | 20.5 | 11.8 | 0.9 |
| 150x150 | 271 | 361 | 418 | 48 | 20.5 | 23.9 | 1.3 |
| 300x300 | 1,117 | 1,444 | 594 | 48 | 19.0 | 25.2 | 1.5 |
| 500x500 | 3,290 | 3,969 | 448 | 48 | 16.0 | 24.3 | 2.3 |
Memory and first-view time do not grow with the map: live chunks are capped at 48, and a whole-map shadow canvas (6 MB at 40x40 up to 977 MB at 500x500) is never built. Draw cost grows slowly (p95 0.3 to 2.3 ms) with the number of props to sort. Map construction is 1-7 ms.
Repeated transitions (80 scene rebuilds alternating a 40x40 and a 24x24 map, old scene's worker stopped): 160 workers created, **160 terminated, 0 alive at the end**; retained JS heap after forced collection 2.3 MB at 20, 40, 60 and 80 cycles (no growth) and 0.4 MB at the end; build to first chunk median 253 ms, p95 342, max 373. Not measured: GPU and canvas pixel memory (the browser does not expose it; chunk bytes are estimated), thermal throttling, a real phone.
Technical debt recorded: no true-circle terrain primitive (section 4); the art baseline `art/baseline_4a0` is out of date (bridge and landscape changes) and should be re-recorded when the owner accepts the look; `viewReadyMs` is above the 300 ms target in this headless environment at every size (a start-up cost, not a size cost).

## 7. Verification actually run
typecheck clean; vitest 77 files, **1,082 tests passed**; `npm run build` ok; browser smoke **221/221** (60 fps walking in the phone profiles, drops only at 6x CPU throttle); touch verify **78/78**; `assets:check`, `skills:check` pass; world-measure ran without page errors. **Not verified:** anything on a physical device (real finger accuracy, safe areas, the artifact viewer's actual frame, browser bars, thermals); the artifact was rebuilt from this branch and checked only by the same headless runs.

## 8. Decisions that need the owner (kept separate)
1. Apply the water overlay candidate (recommended: tile grid, coverage 0.15) and/or the decal despill candidate (recommended).
2. Keep or unify the decal anchor convention (recommended: keep and document).
3. A true-circle terrain primitive in the baker (section 4).
4. Re-record the art baseline after the owner accepts the current look.
