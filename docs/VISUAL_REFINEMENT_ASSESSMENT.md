# Visual refinement assessment (roadmap step 2)

Analysis only: no assets were generated or processed and no game code changed. Evidence: `art/screens/compare_concept_vs_ingame.png` (approved Millbrook concept left, the mill quarter in game right, same height), `art/screens/*`, `art/contact/*`, and measurements of both images.

## 1. Verdict
Asset quality is **not** the main gap: processed buildings, trees, props and the hero hold the reference look. The gap to the concept is mostly **scene composition and environmental richness**, followed by a few specific asset deficiencies. About two thirds of it can be closed without new art. The mill quarter is therefore a sound basis for the benchmark (step 4) once step 3 supplies the few assets below.

## 2. Measured comparison (concept vs in-game portrait screenshot)
| Measure | Concept | In game | Reading |
|---|---|---|---|
| Green-dominant pixels | 29% | 62% | far too much open grass |
| Luminance contrast (std) | 0.203 | 0.147 | flatter; no shadows or dark undergrowth |
| Distinct colours (coarse) | 288 | 138 | half the variety: few stone, water, wood, cloth accents on screen |
| Mean saturation | 0.46 | 0.52 | in game is slightly more saturated, concept is richer through variety, not intensity |

## 3. Deficiencies, causes and remedy
Class: **A** fixable with existing assets and code, **B** reprocess, **C** needs new or regenerated art, **D** design/layout.

| # | Deficiency (concept vs game) | Cause | Remedy | Class |
|---|---|---|---|---|
| 1 | Large empty grass areas; the concept has almost no bare ground | sparse prop density; map layout is a test grid; 38% of tiles carry grass patches only | scatter bushes, flowers, tufts, rocks, mushrooms, ferns, logs with density rules; place the many vegetation and object assets already processed (not yet used: lamp post, flower boxes, crates, barrels, haystack, rocks, trough, wheelbarrow, notice board) | A |
| 2 | Straight, 2-wide, flat orange road; concept path winds, varies in width, has grass tufts and stones | generated road follows the ascii grid; dirt texture is flat and saturated orange | layout: wind paths, vary width; recolour/shift the dirt texture toward the concept's tan with darker flecks; add pebble and tuft decals along edges | A (layout, recolour), C (a richer dirt tile) |
| 3 | Plaza is a hard rectangle; concept is an organic cobbled square with planters, steps and a fountain/well | rectangular tile block; only one cobble texture plus one diamond tile | organic outline (the ground bake already spreads edges), planters from `flowerbox`, well with surrounding flowerboxes, fountain asset exists on sheet 05 (unprocessed) | A, B (process fountain, stone steps) |
| 4 | No shadows or depth: concept has soft contact shadows under buildings, trees, props and characters | none implemented | procedural dark ellipse/band shadow decals per sprite (a 1-bit dither blob at low alpha, palette-safe), plus a darker grass band under tree canopies | A (code) |
| 5 | Water is a flat blue strip; concept has stone banks, cliffs, a waterfall, lily pads, stepping stones | one water pair, procedural mud bank | use `lilies`, `water_shallow`, supplied cliff and waterfall tiles (processed? only some; cliff rows on sheet 01 are unprocessed), rocks along banks | B (process cliff, waterfall), C (river corners if missing) |
| 6 | Tree "wall" at the map border and uniform tree spacing; concept uses big overlapping canopy clusters with undergrowth | border trees at every tile, four variants chosen by hash | irregular clusters with bushes and ferns underneath, larger oak and the ancient tree (sheet 03, unprocessed) as focal pieces, varied spacing, dark undergrowth to raise contrast | A, B |
| 7 | Hero reads small and the world slightly empty of people; concept shows 7+ NPCs, a farmer, a child, a sheep | no NPC sprites supplied; only one hero | NPC and animal sheets (step 5) | C |
| 8 | Pixel-density mismatch: trees (~2-4 art px per source pixel) and buildings (~2) look chunkier than terrain and hero (~1) | sheets generated at different scales; trees come from the coarsest sheet (about 6.6 source px per pixel) | policy decision, then either regenerate trees (and ideally buildings) at the terrain's pixel size, or standardise everything at a coarser logical resolution | C (regenerate) or D (policy) |
| 9 | Props small beside the hero (stall, well, bench, crates) | scales set conservatively from the first pass | retune per-asset scale in the manifest (stall already raised 0.42 to 0.55; props 0.30 to about 0.40; the concept's stalls are roughly 2x hero width); one number each | A |
| 10 | Colour: in game one dominant mid green; concept uses warm yellow-greens, deep blue-greens, many accent hues (purple roofs, blue awnings, flower beds) | only red/blue roofs and few accents used; plain grass dominates | use the green, blue and cream stall awnings, purple/blue roof variants (sheet 02 has red, blue, brown roof sets), banners, flower beds, laundry line; grade grass between two tints by region | A, B (process roof/awning variants) |
| 11 | Stone detail: concept uses stone walls, steps, retaining walls, cliffs | none placed | process stone wall, steps (sheet 04 and 05) and place around plaza, mill and garden | B |
| 12 | Watermill sits flat on grass beside a straight river; concept has it on a rocky stream with a visible waterfall | layout and missing cliff/waterfall pieces; wheel animation wobbles | place mill against a rocky bank using cliff tiles, waterfall tiles (sheet 01 row 5, sheet 05 trough/ waterfall box); regenerate a consistent wheel rotation strip | B, C |
| 13 | Door and window glow: concept buildings glow warm at dusk and lamps cast light | no lighting; day/night tint is a flat overlay | optional later: additive light sprites for windows and lamps at night (presentation only) | A (code), deferred |
| 14 | Dialogue banner and overlay controls cover the picture | UI choice | not an art problem; controls are already adjustable | n/a |

## 4. What the processed assets proved (and did not)
- Proved: buildings, trees, props, hero and terrain textures can be converted with their quality intact (128 colours); alpha must be rebuilt (soft matte); hero animation works; the renderer, layering, collision separation and performance (60 fps at 6x throttle) are sound.
- Not proved: transitions as authored tiles (each supplied tile covers one case); a consistent wheel animation; pixel-density consistency across sheets; any NPC, interior or UI artwork.

## 5. Assets still unprocessed that already exist on the supplied sheets (class B, no regeneration)
Cliff and waterfall tiles and stone steps (terrain sheet rows 5-6); stone retaining wall, steps (objects/structures); fountain, shrine, thatched shelter, barn/stable, bridges variants (structures); green/blue/cream market awnings and produce crates (structures, sheet 05); purple and brown roof sets and more buildings (architecture); the large ancient tree, dead trees, stumps, logs, ferns, ivy, mushrooms, crops (vegetation); banners, lamps, wall lanterns, flower planters (architecture, objects).

## 6. Proposed targeted generation list for step 3 (to be confirmed by the owner)
1. **Terrain transitions:** a complete 47-case set for grass/dirt, grass/cobble, grass/stone-cliff and grass/water, drawn at the same pixel size as the terrain. 
2. **Dirt:** two richer path textures (tan with pebbles, and a worn-edge variant).
3. **Water:** river corner/end pieces, rapids, a waterfall column, stepping stones.
4. **Watermill wheel:** a consistent 8-frame rotation strip (same camera, centre and size), plus a wheel-in-water splash overlay.
5. **Pixel-size-matched trees and building shells:** regenerate (or re-export from the references) at the terrain's pixel size; this is the largest quality decision (see 8).
6. **Shadow/ambient-occlusion sprites:** soft contact shadows for buildings, trees, props and characters (or accept procedural shadows, class A).
7. **Characters (step 5):** NPC walk sheets in the same 32x48 convention (merchant, innkeeper, farmer, child, elder, guard, animals: sheep, dog, chickens); a layered/clothing-swappable hero base; interior tileset and furniture; portraits for key recurring characters; UI/inventory art.
Specification to give the generator for each sheet: target pixel size (one art pixel = 1 px at 32 px tiles), fixed camera angle, 1 px dark outline, shared palette ramps (taken from `docs/reference/palette_study.png`), transparent background delivered as true alpha, and grid-aligned cells with a stated cell size so slicing is exact.

## 7. Improvements that need no new art (proposed content for step 4, not started)
Winding paths and an organic plaza; denser, clustered planting with undergrowth; procedural contact shadows; use of the unprocessed existing sprites listed in 5; per-asset scale tuning; varied awnings and roofs; grass tint variation; lamp posts and planters around the plaza; rocky stream with the processed bank pieces. Measure success against section 2 (target: green share under about 40%, luminance std above about 0.19, colour variety above about 220).

## 8. Decisions needed from the owner
1. **Pixel-density policy:** regenerate trees and buildings at terrain pixel size (best fidelity, more generation), or keep the current mixed look (accepted so far, charming but inconsistent)?
2. **Shadows:** procedural (code) or drawn sprites?
3. **Wheel:** regenerate a rotation strip, or keep the wobbly frames, or a static wheel?
4. **Scope of step 4:** keep the current mill-quarter footprint (32x24) as the benchmark, or enlarge it to roughly the concept's composition?


---

# Part 2: Assessment against the master environmental reference (documentation and assessment only)

Owner direction: `docs/ART_DIRECTION.md` section 9; integrity standards: `docs/ART_STANDARDS.md` section 7; reference image: `docs/reference/millbrook_master_composition.png`. Nothing below was implemented: no gameplay, renderer, artwork, map or stable-branch change was made.

## Acceptance criteria for this task (written before starting, rule 1)
Done means the owner can check: (1) the reference image is stored in `docs/reference/` and named in the docs; (2) sections 1-3 of the owner's brief appear in ART_DIRECTION.md and ART_STANDARDS.md; (3) every asset family in the current atlases is classed A-E with a reason; (4) camera coverage is stated per representative device with the arithmetic reproducible from `src/ui/world/viewport.ts`, for the three comparison targets; (5) a roadmap with dependencies and acceptance criteria separates engine work, benchmarks and reconstruction; (6) Phase 3 debt is reconciled with TECH_BACKLOG.md and the 976/977 count explained from git; (7) Current state updated; committed and pushed to `claude/spatial-prototype`; (8) `git diff` shows only documentation and the reference image. Edge cases that must hold: no renderer/art/gameplay file changed; no claim of a playthrough; unknowns recorded as owner decisions rather than silently decided.

## A. Asset audit (A retain unchanged, B retain with technical processing, C retain with artistic corrections, D regenerate or redraw, E missing, requires production)
Basis: the contact sheets in `art/contact/`, the Phase 1-3 screenshots, and the master reference. This is a visual-assessment classification of families, not a per-pixel review; the per-asset detail lives in `art/manifests/assets.json`.

| Family (count) | Class | Reason |
|---|---|---|
| **Buildings**: inn, cottage, mill, mill_body (4 of 11) | **D** | Near-frontal elevations with tall facades; the reference wants compact, roof-dominant buildings with a small visible facade. Existing art stays preserved and usable for the current benchmark. |
| Shrine, shelter | C | Small, roof-led already; check perspective against the new buildings |
| Fountain (1) | C | Reads top-down enough; the reference has a round basin with a ring of flowers on a circular plaza, so it needs a re-proportioned or redrawn version |
| Market stalls (4 awning colours) and **goods** (8) | **D** (stalls), C (goods) | Frontal stalls; the reference shows awning-top views with goods visible from above. Goods icons may be reusable at small size |
| **Waterwheel** (face-on wheel, 8 study frames, splash) | **D** | The reference shows a nearly edge-on wheel against the mill's side. The face-on wheel and rotated study frames cannot be corrected; the splash frames are B |
| **Trees** (9) and bushes (8) | C (bushes), D (trees) | Tall frontal trees with trunks showing; the reference canopies are rounder and more top-down. Bushes read acceptably. |
| Flowers, tufts, ferns, mushrooms (9), crops (6) | A / B | Small, perspective-neutral; keep. Crops work in the garden; a trellis crop is E |
| **Props** (47): barrels, crates, fences, benches, wells, lamps, signs, carts, haystacks, rocks, logs, stumps, racks | C | Mostly frontal but small; each needs a perspective check at the new camera. Fences need a top-down-friendly run set (C/E) |
| **Character**: hero 12 frames, 32x48 | C | Frames are clean, but the proportion relative to buildings must be set by the owner (decision 4). No NPC sprites exist: E |
| Terrain (Phase 3 T1-T6, atlas) | B | Processed to standard, but source density differs by sheet (30/48/94/60/18). Consistent-density regeneration is D for T3 and T5 |
| Terrain transitions (11 old, replaced by the generator) | A (retired, preserved) | Superseded by the SDF system; originals kept |
| Riverbank sprites (T6, 50) | B | Reeds, rocks, lilies fit; the reference's continuous grey rock edge needs a modular **rock-bank set** (E) |
| Bridges (wood, stone) | C | Wood bridge fits; reference bridge has a flat plank deck seen from above |
| **Missing, E:** circular plaza and ring-road pieces; NPC villagers; laundry line, jars, orchard cart, log stack variants, trellis garden; fountain flower ring; rock-edged river banks; chickens/animals | E | Required by sections 9.1-9.2 |

Preserved: every original sheet remains in `art/source/` read-only; nothing was modified.

## B. Camera and scale assessment (no renderer change)
Current behaviour, from `fitViewport` and `computeScale` with the art-map tile of 32 logical px: the camera fills the window, scaled by the largest **integer** k such that at least 11 tiles show across the shorter side; extra window area shows more world. Reproduced arithmetic (device px = css px x dpr; visible tiles = device px / (32 k)):

| Device (css, dpr) | k | Tile (css px) | Visible tiles (portrait) | Hero height (css px) |
|---|---|---|---|---|
| iPhone SE 375x667 @2 | 2 | 32 | 11.7 x 20.8 | 48 |
| iPhone 13 390x844 @3 | 3 | 32 | 12.2 x 26.4 (20.8 tall in the 664 px test viewport) | 48 |
| Android 360x740 @3 | 3 | 32 | 11.2 x 23.1 | 48 |
| Pixel-class 412x915 @2.625 | 3 | 36.6 | 11.3 x 25.0 | 55 |
| iPad 768x1024 @2 | 4 | 64 | 12.0 x 16.0 | 96 |
| Small 320x568 @2 | 1 | 16 | 20.0 x 35.5 | 24 |

So **current phone coverage is already about 12 tiles across, 21-26 tall: close to target B (12 x 20)**. Comparison targets (portrait, tiles across x down):
- **A, 10 x 16**: needs k = 3.7 (iPhone 13), 3.4 (Android), 2.3 (SE): not integers, so pixel-perfect rendering is only possible at the next integer (k=3 or 4), which gives about 12 or 9 across. Achievable exactly on the 320x568 class (k=2, 10.0 x 17.8) and approximately on iPad (k=5, 9.6 x 12.8). Larger objects and a 48 css px hero; fewer tiles means short sight lines and the 664 px test viewport would show only ~21-26 tiles tall at k=3, so a 16-tall target would *crop* the screen or letterbox it.
- **B, 12 x 20**: k=3 on iPhone 13/Android/Pixel and k=2 on SE already give it (11-12 x 21-26). iPad at k=4 gives exactly 12 x 16. Cheapest and least risky; touch targets unchanged (tile and hero stay 32/48 css px).
- **C, 15 x 25**: needs k = 2.4-2.6 on most phones: integer k=2 gives 17-18 x 35-40 tiles, the hero shrinks to 32 css px tall and the tile to ~21 css px, below comfortable touch targets for tap-to-walk and too small for the new, denser art to read. Fractional scaling would break the pixel-perfect standard.
Implications: pixel-perfect rendering forces integer k, so coverage is a *consequence* of device resolution, not a free choice; the way to change coverage without fractional scaling is to change the **logical tile size** (art authored at 24 or 48 px tiles) or accept letterboxing; orientation changes recompute k (landscape on an iPhone 13 gives about 26 x 12 tiles at k=3 (the 11-tile rule on the short side is what limits vertical readability)); the D-pad and A/B controls overlay the world, so the unobstructed view is smaller than the table (not measured); environmental readability at 15 x 25 depends on the art being drawn for that density. The master reference itself (1024x1536, 2:3) does not fix a zoom.

## C. Recommended production roadmap (nothing authorised yet)
Order, with dependencies:
1. **Engine and tooling foundation (no new art):** (a) start-up and scalability items (TECH_BACKLOG 37-40, 42): first-chunk work off the main thread, shadows per chunk, chunk eviction; (b) an **asset integrity gate** in `tools/assets` and vitest implementing ART_STANDARDS section 7 checks (anchor, alpha/fringe, density, seam, footprint, modular connectivity) plus the identical-camera regression script as a standing step; (c) a **shape primitive** for terrain (ring road, circular plaza from a centre and radii, rendered by the existing SDF system) so a true circle and constant-width ring road exist without per-tile hand shaping; (d) a camera policy decision (owner decision 2) and a `minTilesShort`/tile-size configuration test matrix. Depends on: nothing new. Acceptance: 60 fps and start-up no slower than Phase 2; the gate fails on a deliberately bad sprite; a ring road of constant width renders on a test map; a smoke and regression run (below).
2. **Specification for production art** (owner or ChatGPT Images, as with TERRAIN/WHEEL specs): one density standard (decision 3), the building perspective and facade ratio, character-to-building proportion, edge-on wheel, top-down stalls and trees. Depends on owner decisions 1-4.
3. **Representative benchmark (standalone map, one vignette):** the plaza ring with fountain, inn, two stalls outside the road and a short river reach with the new bank and wheel, on a phone. Reuses Phase 3 terrain, shadows, shore, atlas pipeline, controls. Acceptance: the owner approves on a real phone at the chosen camera; integrity gate green; Phase 3 debt items (below) closed or consciously accepted.
4. **Mill-quarter conversion** to the approved language (the existing 32x24 area), replacing D-class assets one family at a time with before/after shots.
5. **Full Millbrook reconstruction** (not authorised; budgets in DIRECTION_PLAN are guidelines, no map-count target).
Distinction: steps 1 and 2 are foundational; step 3 is a representative benchmark; steps 4-5 are reconstruction.

## D. Technical debt reconciliation (also recorded as TECH_BACKLOG items 42-48)
- **Start-up performance** (Phase 3): art mode appears 0.25 / 0.85 / 1.3 s at native / 4x / 6x CPU versus 0.19 / 0.63 / 0.97 s in Phase 2; longest main-thread block 99-115 / 334-391 / 510-598 ms versus 52 / 227 / 357 ms. Causes: larger truecolor atlas, more noise fields and a blurred distance field per chunk, 2-tile bake margin (44% more window area). Extends item 40.
- **Shoreline collision discrepancy:** auditor measurement: 2,606 px of drawn water on walkable tiles (worst fixed: the (25,14) notch) and ~1,070 px of land on solid water tiles (worst: (23,22) 164 px, (22,2) 137 px). Collision stays authoritative by design; options: constrain how far the mask may leave the tile edge, add a collision-aware "bank" tile row, or author the river as tiles with a one-tile bank margin.
- **Residual seams:** repeat sheets show faint seams on a few tiles; the method is ramp + a narrow cut, one tile rejected (t3_1_2); the metric changed in the audit (three-pixel-gap). A better fix is regeneration with proper seamlessness.
- **Inconsistent source density:** 30/48/94/60/18 art px per tile-equivalent; processing cannot reconcile it. Needs the single-density spec (decision 3).
- **Test count 976 vs 977:** both are real. 976 was the full run at commit `3b02bc6` (Phase 3 implementation); the audit-fix commit `82dbfc7` added one test (`exact at any offset` chunk-identity test in `ground.test.ts`, 19 to 20 tests) and replaced others one for one, giving 977, the current number. The Phase 3 report's section 5 carried the earlier figure. Verified by counting `it(` blocks in both commits; I did not re-run the suite for this docs-only task.

## E. Unresolved owner decisions
1. Is the master reference's **perspective change** (compact, roof-dominant buildings) to be applied to *all* buildings, i.e. regenerate the building set (class D), or only to new Millbrook buildings?
2. **Camera target**: keep the current rule (at least 11 tiles across the short side, integer scale, about 12 x 21-26 on phones), or move towards A or C, which need a different logical tile size or non-pixel-perfect scaling? Recommendation: keep B and treat tile size as an art-production decision.
3. **One density standard** for all terrain and objects (recommendation: 1 art pixel = 1 logical pixel on 32 px tiles, collections regenerated to it).
4. **Character-to-building proportion** (hero 32x48 against buildings; the reference characters look smaller and chunkier) and whether NPC sprites follow it.
5. **Circular plaza**: a true circle (terrain shape primitive) or a tile-approximated octagon?
6. Whether the benchmark is a **new vignette map** (recommended) or the existing mill quarter.
7. Real-phone review of Phase 3 is still pending and gates everything above.

## F. Proposed next phase (needs explicit authorisation)
"Foundation before art": roadmap step 1 only: asset integrity gate, start-up fix, ring-road/circle terrain primitive, camera configuration matrix, with acceptance criteria as listed. No artwork changes, no new art, no gameplay.
