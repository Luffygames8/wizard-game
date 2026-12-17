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

| Device (css, dpr) | k | Tile (css px) | Visible tiles (portrait) | Hero cell height (css px; NOT the visible figure, see part 3) |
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


---

# Part 3: Owner decisions on the assessment, corrections, sequence review and Stage 4A criteria (documentation and planning only)

Decisions are recorded in `docs/ART_DIRECTION.md` section 10 and `docs/ART_STANDARDS.md` section 8. Nothing was implemented.

## Correction to part 2
Part 2's camera table gave "hero height" as the 48 px cell height times k / dpr. **That was the sprite cell, not the visible figure.** Measured from `src/art/millbrook/hero.png` (alpha bounding box of all 12 frames): cell 32x48, **visible height 36 px (37 in `hero_w_idle`, `hero_w_stepB`, `hero_e_idle`), width 18-19 px, 11 px of transparent margin above the head, feet on row 46 (the anchor is (16,46))**. The earlier reports' "about 36 px" was right. Visible hero heights on screen are therefore 0.75 of the values in the part 2 table: 36 css px on iPhone 13 / SE / Android at k/dpr = 1, 27 on a 24.4 css-px-tile device, 18 on a 320x568 @2 device. The 41 px and 47 px candidates correspond to the per-asset scale ladder in `art/contact/character_scale.png` (x1.15 and x1.3 of the source scale, resampled in the pipeline, not at runtime). The preferred evaluation candidate is 41; it is not approved.

## Small-screen scaling discontinuity (investigated by arithmetic; no code run on devices)
`fitViewport` picks `k = floor(shortSideDevicePx / (32 x 11))`, so k, and with it tile size, changes in jumps. Computed from the formula (visible tiles across the short side; "hero" = visible 36 px figure):

| short side css, dpr | k | tile css px | tiles across | hero css px |
|---|---|---|---|---|
| 320 @2 (320x568) | 1 | 16.0 | 20.0 | 18 |
| 351 @2 | 1 | 16.0 | 21.9 | 18 |
| 352 @2 | 2 | 32.0 | 11.0 | 36 |
| 375 @2 | 2 | 32.0 | 11.7 | 36 |
| 320 @3 | 2 | 21.3 | 15.0 | 24 |
| 351 @3 | 2 | 21.3 | 16.5 | 24 |
| 352 @3 | 3 | 32.0 | 11.0 | 36 |
| 375 @2.625 | 2 | 24.4 | 15.4 | 27 |
| 412 @2.625 | 3 | 36.6 | 11.3 | 41 |

Findings: (1) at dpr 2 the tile **doubles** between a 351 and a 352 css-px short side (16 to 32 css px, 22 tiles to 11): a 320x568 phone gets a world drawn at half the size of a 375x667 phone, with a 18 css px hero, which is below a comfortable touch and readability size; (2) at dpr 3 the jump is 21.3 to 32 (x1.5); (3) at 2.625 devices sit between, with tiles 24.4 or 36.6 css px; (4) the table assumes the full window is available, but real viewports lose browser chrome, safe areas and the control overlay, which moves a device across a threshold unpredictably; (5) the 11-tile rule counts the *short* side, so in landscape the vertical count decides. Candidate remedies to evaluate in Stage 4A (none chosen): a lower `minTilesShort` for very small screens (k=2 at 10 tiles on 320 @2 gives exactly 10.0 x 17.8 tiles and a 36 css px hero), subtracting safe areas and control obstruction before choosing k, accepting a documented per-class set of k values, or later an optional zoom setting (preserved as a possibility, not designed).

## Review of the proposed sequence 4A, 4B, 4C
**Technically appropriate overall**, with these dependency adjustments:
1. **4B's regression infrastructure must exist before 4A changes rendering**, otherwise 4A has nothing independent to prove "no visible change". Resolution: put a small **4A-0 baseline step first** inside 4A: freeze the Phase 3 identical-camera screenshots and per-chunk pixel hashes (`millbrook_mill`, 6 positions, portrait and landscape) as the reference, plus the existing smoke and perf scripts. The full 4B tooling (integrity gate, diffing, dashboard of checks) remains a separate stage.
2. **4C depends on 4A only partly**: the circular primitive is pure terrain geometry (SDF system, `ground.ts`) and its walkability validation is a map/collision matter, independent of camera and startup work. It depends on **4B's** modular-connectivity and regression checks to be verifiable (constant road width, continuity), and on owner decision 3 (density) for its texture inputs. It does not depend on the camera test matrix.
3. **Shadow scalability and chunk management (backlog 37, 38) come before the primitive** only if the benchmark map will be larger than the mill quarter; they are not needed for the primitive itself. Keep them in 4A as owner specified.
4. The **camera test matrix** is largely independent and cheap; it can run first and may change `minTilesShort`, which affects what every later screenshot baseline means. So the camera decision (provisional B) should be fixed *before* the 4A-0 baseline is frozen, or the baseline must record the camera configuration it was taken at.
5. **Character sizing** (36/41/47) must not be applied during 4A-4C; it changes every sprite-to-terrain relation and would invalidate baselines. It stays an evaluation in the artwork stage.
Recommended order: 4A-0 baseline (recording camera configuration) then 4A, with 4B and 4C in parallel only if their file sets are disjoint (4B: `tools/assets`, tests, scripts; 4C: `src/ui/world/art/ground.ts` and map content), otherwise 4A, 4B, 4C in sequence. Delegation: `world-ui-developer` is suitable for 4C map work and `testing-specialist` for 4B tests; `game-architect` is justified for the 4C terrain-primitive API because it is a reusable cross-map design; `code-auditor` after each stage.

## Proposed acceptance criteria for Stage 4A (rendering foundation, start-up, shadows, chunks, camera matrix)
Scope: `src/ui/world` renderer and art-scene performance and configuration only. No artwork, no gameplay, no save-state change, no change to `millbrook_mill` layout or collision, no character resize, no camera zoom feature.

**What the owner can check on a phone or in the preview:**
- A1. The Phase 3 mill quarter looks the same as today (identical-camera before/after screenshots show no visible difference except where a criterion says otherwise), in portrait and landscape.
- A2. Entering the art test appears and fills with terrain no slower than Phase 2: art mode appears within 0.2 s native, 0.65 s at 4x CPU and 1.0 s at 6x CPU, and every visible chunk is painted within 0.45 / 0.95 / 1.3 s (Phase 2 figures plus 10 percent); the longest main-thread block is at most 80 ms native and 300 ms at 6x CPU (targets; to be confirmed after profiling, see A9).
- A3. Walking never drops below 58 fps on the iPhone 13 and Android profiles at 1x and 4x CPU.
- A4. A map of about 150 x 150 tiles (a synthetic test map, not content) can be entered and walked across without a canvas-size failure, and memory stays under a stated budget (target: under 150 MB total for the art scene).
- A5. Walking away from a region and back leaves memory bounded (distant chunks are released) and the terrain returns identical.
- A6. Camera matrix: a table and screenshots for at least: 320x568 @2, 360x740 @3, 375x667 @2, 390x844 @3, 412x915 @2.625, 768x1024 @2, each portrait and landscape, with actual available viewport (browser chrome excluded), safe-area insets, control-overlay obstruction, and the visible 36 px hero, stating tiles visible and unobstructed. A recommended `minTilesShort`/k rule with the small-screen discontinuity either removed or consciously documented; provisional configuration B is unchanged unless the owner approves a change.

**Edge cases that must hold:**
- A7. Reduced motion shows a still water surface and no camera glide; with the worker unavailable (blocked) the world still renders via the synchronous path; with the atlas missing the placeholder renderer still works; a window resize or orientation change mid-walk keeps the hero centred and chunk drawing correct; a save/load in the art test returns the hero to the same tile; first entry on a fresh run with no meta progress works; the ordinary (non-art) Millbrook map, menus and simulator are untouched (their tests pass).
- A8. Determinism: a reload never changes terrain, decor or glints; chunked bakes remain pixel-identical to the whole-map bake at unaligned offsets (existing test) including after any new margin, shadow or eviction logic.

**Verification method (stated in advance):**
- A9. Reproduce-before-fix: profile start-up first (Chromium performance trace; bake time per phase) and record which cost dominates before any change; record each change's measured effect; no change kept that does not help. Targets in A2 may be revised only by owner decision after profiling.
- A10. Checks to run and report: typecheck; full vitest; smoke script (206 checks); the frozen baseline screenshots and perf script (4A-0); the large-map synthetic test; an independent `code-auditor` review; the four core regression scenarios (normal run, death with meta carryover, save/load mid-run, fresh first run) re-checked because 4A touches the shared renderer path. The report must separate what unit tests and headless Chromium showed from what needs a real phone.
- A11. Not verifiable without a physical device (to be flagged, not claimed): real touch ergonomics, thermal and battery behaviour, true device pixel ratios and safe areas on hardware, perceived smoothness.

## Open questions that affect Stage 4A
Q1. Are the A2/A3/A4 targets right (they are Phase 2 figures plus ten percent, a 58 fps floor and a 150 MB budget I chose, not owner numbers)? Q2. May the camera matrix propose lowering `minTilesShort` for very small screens, or is B frozen until after the phone review? Q3. Should 4A-0 baseline freezing wait for the owner's Phase 3 phone review, in case it changes the camera or terrain?

---

# Part 4: Stage 4A report (rendering foundation) and touch interaction assessment

Authorised by the owner after the physical phone review of Phase 3. Scope: Stage 4A and the touch assessment only (no Stage 4B/4C, no artwork, no character resize, no new interiors or NPCs, no new gameplay, no new touch behaviour). Branch `claude/spatial-prototype`; stable untouched.

## 1. Owner's phone review (recorded; not final approval of the architecture or the environmental artwork)
Walking and movement feel good (preserve). The 36-37 px visible character is satisfactory (baseline). Portrait is preferred and primary; **landscape feels substantially worse**. Controls acceptable, may need refinement. Grass and terrain generally acceptable but need eventual visual refinement. **Tapping certain locations produces no apparent response.** Phase 3 is provisionally accepted as the current terrain and rendering foundation.

## 2. Acceptance criteria (A1-A11 as approved) and results
Legend: MEASURED = run and recorded; ESTIMATED = computed from sizes or arithmetic; NOT VERIFIABLE = needs hardware.

| # | Criterion | Result |
|---|---|---|
| A1 | Mill quarter looks the same, portrait and landscape | **MET (measured).** 12 reduced-motion screenshots (6 positions x portrait/landscape) taken after the changes are byte-identical to the 4A-0 baseline (`art/baseline_4a0` versus `art/screens/stage4a`); chunk ground and shoreline hashes identical (`scripts/terrain-hashes.ts --check`). Intended transient difference: while a chunk is still being baked the screen now shows a cheap tile-textured stand-in (a few ms) instead of flat green, and nothing is baked on the main thread any more. Normal-motion frames cannot be pixel-diffed (the river animates). |
| A2 | Start-up targets (art mode appears 0.2/0.65/1.0 s; first view painted 0.45/0.95/1.3 s; longest block 80 ms native, 300 ms at 6x; at native/4x/6x CPU) | **Mostly met in the final run, not consistently; relaxations NOT requested.** Final 5-run medians (art mode / first 6 chunks / view complete / longest block): 1x portrait 168 / 479 / 482 / 0 ms; 1x landscape 164 / 439 / 624 / 0; 4x portrait 566 / 878 / 896 / 198; 4x landscape 553 / 924 / 1159 / 201; 6x portrait 839 / 1169 / 1184 / 322; 6x landscape 863 / 1210 / 1436 / 330. Misses against the targets: first-6-chunks 1x portrait 479 vs 450; longest block at 6x 322-330 vs 300; view-complete is a stricter metric than A2's wording and is reported for honesty. Earlier 3-run and 5-run measurements in the same session were slower (for example 4x art mode 598-656 ms, 6x longest block 353-379 ms): **run-to-run variation on this shared machine is about +-25%**, so single numbers must not be over-read. |
| A3 | Walking at least 58 fps (iPhone 13, Android profiles, 1x and 4x) | **MET (measured).** Smoke walking test: 59.5-60 fps in every art configuration (1x/4x/6x), p95 frame 16.7-16.8 ms, art draw p95 0.5-2.3 ms, worst single draw 9.8-40.5 ms (Phase 3 first-frame worst was 105 ms). |
| A4 | 150 x 150 tile synthetic map enterable and walkable, bounded memory (target under 150 MB) | **MET, memory ESTIMATED.** `scripts/stress-largemap.mjs`: 4800 x 4800 px map, 714-frame walk end to end and back with the real scene, worker, artwork and canvases: no page errors, live chunks capped at 48 (peak 48), 166 evicted, 214 bakes; JS heap peak 78 MB (worker) / 103 MB (no worker); chunk canvases about 16 MB (computed from sizes); **estimated total about 98 MB**; draw p95 0.3 ms with the worker. The previous whole-map shadow layer would have been an 88 MB canvas (above iOS Safari's canvas limit). Canvas pixel memory is not visible to the JS heap, so total memory is an estimate. |
| A5 | Walking away and back keeps memory bounded and terrain returns identical | **MET.** Eviction is least-recently-used and never touches the current view and its ring (unit tests, including an ordering test over three successive views); the chunk at the map origin had the same fingerprint after being evicted and rebaked in the browser run and the same final picture in the unit test. |
| A6 | Camera matrix | **MET (measured in headless Chromium at emulated sizes), see section 4.** |
| A7 | Edge cases | **MET** with new smoke checks (210 total): no `Worker` at all (synchronous bake, still plays and tap-walks), reduced motion (two frames a second apart byte-identical), resize/rotation in the middle of a walk (walk finishes at the tapped tile, scene intact), artwork blocked (placeholder fallback, existing), save/load and reload restore (existing), first run (smoke starts fresh). The ordinary Millbrook map, menus and simulator were not touched. |
| A8 | Determinism | **MET.** Terrain hashes identical; chunked bakes equal the whole-map bake at unaligned offsets including the new 1-tile window (new test); an independent fuzz by the auditor compared old and new code on 1,153 random regions (793 on the 1-tile window) with zero differences. |
| A9 | Profile before changing | **DONE**, see section 3. |
| A10 | Checks | typecheck clean; vitest **988/988** (977 plus 11 new); smoke **210/210**; simulator `sensible_wizard --meta all --runs 12`: 12 runs, 0 crashes, outcomes 4 old age, 3 dark-lord wins, 3 deaths, 2 founder-lineage wins; independent audit (section 6). Core regression scenarios: see section 5. |
| A11 | Needs a physical device | Not verified: real touch ergonomics, thermal and battery behaviour, true device pixel ratio and safe-area insets (headless Chromium cannot reproduce them), perceived smoothness, the Claude artifact viewer's real viewport. |

## 3. Profiling (reproduce first) and changes
Baseline (4A-0, same machine, same script) and a same-session Phase 2 build gave nearly identical start-up (art mode 290 vs 275 ms at 1x, 1297 vs 995 ms at 4x, 1628 vs 1752 ms at 6x): **the Phase 3 start-up "regression" reported earlier was largely measurement drift on a slower machine**, not a code change. Profile (CDP sampler, 4x CPU) showed the main thread spent its time in: the synchronous bake of the chunk under the hero (about 125 ms native: distance passes), a whole-atlas readback per frame id (about 45 ms), the whole-map shadow layer (17-100 ms), and then, outside the art system, the engine and text UI (`Play` computing `actionMenu`, `newRun`: 150-250 ms at 4-6x). Changes, each verified against the baseline: (1) no main-thread bake while a worker exists: chunks show a cheap pattern-filled stand-in until the real chunk arrives; (2) requests nearest the view centre first; (3) a pool of two workers on 4+ core devices; (4) the atlas is read back once and sliced; (5) exact 1-tile bake window for chunks with no water within 2 tiles (2 tiles otherwise), and one distance pass fewer per land level; (6) shadows are built per chunk on demand (no whole-map buffer); (7) bounded chunk retention with LRU eviction and canvas release, stats `live/evicted/maxChunks/estBytes/viewReady` in `renderStats`; (8) a scene we have left stops its workers. Effect (final medians vs same-machine Phase 3 baseline, portrait): longest main-thread block 130/677/630 ms to 0/198/322 ms at 1x/4x/6x; art mode 290/1297/1628 to 168/566/839 ms. **Remaining blocks are mostly not art**: the placeholder world shows the same 290-550 ms entry blocks at 6x (TECH_BACKLOG 57).

## 4. Camera and orientation (no policy changed; comparisons for approval)
Measured by `scripts/camera-matrix.mjs` (art test, emulated viewports and pixel ratios, real canvas and control boxes; `art/manifests/stage4a_camera_matrix*.json`; shots `art/stage4a_camera_shots/`). Portrait is unchanged: k = 3 on 360-412 css px wide phones at dpr 3 (tile 32 css px, hero 36 css px, 11-12 tiles across, 20-26 down), controls cover 12-20% of the picture, the hero is never under a control.

**Why landscape feels worse (reproduced).** The rule counts tiles across the SHORT side, which in landscape is the height left after the browser's bars. On a phone that is about 300-340 css px, below the 352 css px at which k=3 is possible at dpr 3, so the scale drops to k = 2: tile 21.3 css px, **hero 24 css px instead of 36**, 14-16 tiles tall, the whole 32 x 24 map almost visible with black side bars (`art/stage4a_camera_shots/landscape_844x340_mt11_top_vs_mt9_bottom.png`, top). A 667 x 310 @2 landscape drops to k = 1 (hero 18 css px). Portrait never crosses that threshold. The Claude artifact viewer, which embeds the page in a frame of unknown size, would behave the same way; its real size is not verified.

**Comparison for the owner's approval (not implemented; `?mintiles=N` is a test override only, the default is unchanged).** Short-side rule of 9 instead of 11, tested on every viewport:
- Landscape in-browser 844 x 340 @3: 11 gives k=2, hero 24 css, 15.9 tiles tall; **9 gives k=3, hero 36 css (as in portrait), 10.6 tiles tall.** 740 x 320 @3 and 667 x 310 @2 behave the same (hero 24 or 18 to 36).
- Portrait with 9 applied globally would change the preferred portrait view on iPhone 13 (k=4, hero 48 css, 9.1 tiles tall): so a rule of 9 must apply to **landscape only** (an independent configuration per orientation), with portrait staying at 11.
- 320 x 568 @2 portrait: 11 gives k=1 (hero 18 css, 20 tiles across); 10 or 9 gives k=2 (hero 36 css, 10 across, 17.8 tall), which removes the small-screen discontinuity in portrait too. The 10-versus-11 choice affects only devices between 320 and 351 css px at dpr 2, and 320-351 at dpr 3.
- Control coverage is 13-21% in both orientations; the hero was never under a control. The D-pad is a 172 css px square, which is 44-50% of a 340-390 px landscape height: world tiles beneath it cannot be tapped (section 5).
Recommendation: per-orientation rules (portrait 11 unchanged, landscape 9; very small portrait screens 10), decided after the owner has compared the shots. Safe-area insets are in the CSS (`env(safe-area-inset-*)`) but could not be exercised in headless Chromium.

## 5. Touch interaction assessment (reproduced; no behaviour changed)
Method: `scripts/touch-assessment.mjs` (fresh page per case; real touch events at computed screen positions; overlay hit test), results in `art/manifests/stage4a_touch_assessment.json`. Direction and proposed solution: `docs/UI_DIRECTION.md` section 21.
- **Responds correctly:** open grass, road, bridge deck, garden soil; the inn **door tile** (enters the inn); the **stall counter mark tile**, the bench and the sign (approach, face, open the panel); all four NPCs on the ordinary Millbrook map (approach, face, conversation opens).
- **Silent no-op (confirmed):** inn walls (two samples), the stall's right half, well, crates, scarecrow, mill, garden fence, cottage, river water: every solid tile without a mark. No movement, no feedback.
- Classification of the owner's list: **missing interior destinations**: only the inn has an interior (mill, cottage have none: content gap, not a bug). **Unimplemented interactions**: well, crates, scarecrow, mill have no interaction defined (content gap). **Incorrect hitboxes: CONFIRMED**: the target is exactly one tile (the door tile, the stall's M tile) while the artwork spans several (inn about 5.75 tiles wide, stall about 2.3), so tapping the visible door art beside the door tile or the stall's other half does nothing. **Touch coordinate conversion: NOT a defect**: 16 real touches on four viewports (390x664, 844x340, 664x390, 320x568) all arrived at the tapped tile when not intercepted. **Pathfinding: no failures** in the tested set (breadth-first; unreachable returns null silently). **Control overlay interception: CONFIRMED**: the D-pad container (172 x 172 css px) has pointer events on and 57.6% of its area is empty cells between the four buttons; in landscape the tile (3,11) lay under it and the tap was received by the D-pad and ignored. **Existing logic limitation:** targets are only NPCs or solid tiles carrying a mark, and a failed plan shows nothing.
- Cancellation: a new tap and held movement cancel the current path (existing driver tests); not changed.
Proposed solution and test plan: `docs/UI_DIRECTION.md` section 21 (target regions from visible artwork, resolution order, feedback for unavailable destinations, D-pad container ignoring pointer events). **Not implemented**, awaiting separate authorisation.

## 6. Independent audit (Opus `code-auditor`) and fixes
Verdict: ship after fixes; no blockers. It verified by running fuzz comparisons (old versus new bake byte-identical on 1,153 random regions), per-chunk shadow equivalence, eviction safety and the worker pool's failure paths. Fixed: shadow culling now uses the exact cached mask bounds (the earlier heuristic could skip a shadow for an unusually long light vector); the previous scene's workers are stopped when the map changes (they could outlive it on maps larger than the chunk budget); weak tests replaced (the LRU test now proves ordering over three views; the determinism test compares the final composited picture; vacuous assertions removed; wrong comment corrected); the stress script now fails above an estimated 150 MB; the `viewReady` flag and a stricter view-complete timing were added because "6 chunks baked" can stop before every visible chunk is baked (kept for like-for-like comparison with Phase 2 and 3, both reported). Accepted and recorded: a late-arriving chunk is stamped as just used (minor LRU quality); no vitest covers the worker pool itself (covered by the browser smoke and stress runs: a fake `Worker` test is listed as follow-up); about 57 MB of camera shots were committed once and have since been pruned to 11 MB.

## 7. Regression scenarios (rule 6): what was and was not run
There is no single runnable "core scenarios" script yet. Mapping used this stage: (1) normal run: simulator 12 runs, 0 crashes, plus 988 unit tests; (2) death with meta carryover: simulator with `--meta all` (3 deaths, 4 old-age endings) and the existing meta and legacy tests, **not a UI playthrough**; (3) save/load mid-run: smoke checks (slot load restores the spatial position, reload plus Continue restores the art-map position, autosave) and the v11 fixture tests; (4) fresh first run: smoke starts fresh runs. Recommended follow-up for Stage 4B: one runnable script that executes all four through the real UI.

## 8. Recommended next authorisation
1. **Camera policy decision** from section 4 (landscape rule 9, very-small-portrait rule 10) as a small, separately verified change. 2. **Touch fix, small and safe first:** the D-pad container ignoring pointer events (CSS) and visible "can't" feedback on failed taps; then the artwork-derived target regions (section 5) as its own stage. 3. **Stage 4B** (asset integrity and visual regression), including the runnable regression-scenario script. 4. The **entry-cost** item (TECH_BACKLOG 57) if the owner wants the remaining 6x blocks reduced, since it touches shared UI.

---

# Part 5: Stage 4A review findings, Stage 4A.1 (camera and orientation) and Stage 4A.2 (touchscreen interactions)

Authorised by the owner after provisionally accepting Stage 4A. Work in this order, each verified and committed separately: (R) review findings, (4A.1), (4A.2). No Stage 4B/4C, replacement artwork, Millbrook reconstruction, new content or gameplay. **Acceptance criteria, written before implementation:**

## R. Review findings
- **R1 Performance reporting.** `viewReadyMs` (every chunk the first view itself needs is baked) is the primary measurement of A2; the six-chunk time is kept as `allChunksMs` for historical comparison only. Every remaining target miss is listed with its measured value and the report never says A2 is complete. Further broad engine and text-UI optimisation is out of scope.
- **R2 Worker lifecycle.** First reproduce, with a failing test, whether leaving a scene while `startWorker()` is awaiting its module import can create workers after `stopWorker()`. If confirmed: a cancellation guard; leaving and immediately re-entering still starts exactly one pool and the chunks bake; no worker survives a scene change. Pool tests cover start-up (pool size, init message), failure (one worker fails, all fail, import fails: main-thread fallback), cancellation, scene change and re-entry, and duplicate arrivals.

## 4A.1 Camera and orientation (prototype evaluation settings; portrait, character size, walking speed and controls unchanged)
- **C1** Normal portrait uses the existing rule of 11: on standard portrait phones (375x667@2, 390x664@3, 390x844@3, 360x740@3, 412x915@2.625) and iPad portrait the scale, logical size and canvas are identical to the legacy policy (unit table and matrix), and the portrait screenshots are byte-identical to the legacy ones.
- **C2** Landscape uses a short-side rule of 9, with one guard I add for approval: the scale never exceeds what the same device would use in portrait when the device's physical short side is known (so landscape never makes the character larger than portrait does). A switch restores the uncapped rule of 9 for comparison.
- **C3** Very small portrait displays use a rule of 10 only where rule 11 would give a tile smaller than 24 css px AND rule 10 yields a larger integer scale (320x568@2, 320-351 css px wide at dpr 2 and 3).
- **C4** Rendering stays integer-scaled (no fractional scale except the existing below-1x fallback); `?camera=legacy` restores the old behaviour exactly (tested).
- **C5** Orientation changes with the hero walking, across a map transition (outdoors to the inn and back) and with the Start menu open leave the hero on its tile, the camera following it, no exceptions, the walk finishing, and the menu usable.
- **C6** Verified for small (320x568@2, 360x640@3), standard (375x667@2, 390x844@3, 390x664@3), large (412x915@2.625, 430x932@3) phones and tablets (768x1024@2, 1024x768@2) in both orientations: scale, tile and hero size in css px, tiles shown, control coverage, hero not under a control.
- **C7** No unintended loss of navigational visibility: every case where the number of tiles shown in either axis falls compared with legacy is listed and judged (a smaller count with a larger, portrait-equal character is an intended trade and is stated as such); camera clamps at map edges and a map smaller than the view stays centred.
- **C8** Identical-position before/after screenshots (legacy versus new) for the standard cases, plus the matrix and performance no worse than 4A.

## 4A.2 Touchscreen interactions
- **T1 Control interception.** Only the four D-pad buttons, A, B and Start intercept touches. A touch in an empty D-pad cell reaches the world and walks; a touch on a button never also activates a world tap.
- **T2 Reusable, artwork-aware target regions**, data on the art map, tied to existing interaction identifiers (door, facility and sign marks, NPCs), independent of collision footprints. A tap resolves in this order: a control, an NPC (its drawn figure, including the head), a target region (its rectangle intersected with the sprite's opaque pixels), then the plain tile.
- **T3 Behaviours.** An accessible entrance responds throughout its doorway and entrance-step region and approaches and enters. A market stall responds on its counter, canopy and merchandise and approaches and opens the shop. An NPC approaches and starts the conversation. An existing interactive object (bench, sign) approaches and does its interaction. The roof, walls and unrelated decoration do **not** activate a door. Decorations with no interaction (well, crates, scarecrow, mill, cottage) stay inert.
- **T4 Feedback.** Accepted destination: an immediate subtle ping. Unreachable destination: brief "No way there". Blocked terrain or inert decoration: a faint grey mark, no text. A facility with nothing available: truthful short line. A target that is no longer there on arrival: truthful short line. Locked entrances and unavailable interactions use a reason only if the game state actually produces one (no such door lock exists in the data today, so the reason path is implemented and unit-tested but cannot appear in play). Repeats of the same message within 1.5 s are suppressed; successful taps show no text.
- **T5 Movement and cancellation.** Ordinary tap-to-walk, D-pad, keyboard and A/B behave as before. Held movement, a key, a new tap or A/B cancels a pending walk and interaction. On arrival the intended target is revalidated (still there, adjacent and faced, reached by a path that respects collision); a moving NPC is re-planned to up to twice, otherwise the walk ends with a truthful message. No interaction through walls, inaccessible terrain or at invalid distances; access requirements unchanged.
- **T6 Missing content.** No cottage or mill interior, NPC, system or shop inventory is created; unavailable content is distinguished from broken logic in the report.
- **T7 Tests.** Unit tests for the resolver, region/opaque gating, overlaps, planning, cancellation, revalidation and feedback rules; real-touch browser tests on different parts of each interactive sprite in portrait and landscape, transparent sprite pixels, D-pad gaps, camera movement, map boundaries, an interrupted approach, a moving NPC, state-locked input and an orientation change during an approach; the existing 210 smoke checks keep passing.
- **Verification for both stages (owner's list):** typecheck, full vitest, mobile smoke, performance comparison, the core regression scenarios (as mapped in part 4, section 7, stated honestly), an independent audit, rebuilt and updated artifact, Current state updated. Physical-phone items are listed, not claimed.

## Results: R (review findings) and 4A.1 (camera and orientation)

**R1 Performance reporting.** `viewReadyMs` is now the primary A2 measurement and is printed by `scripts/perf-startup.mjs` next to the historical six-chunk `allChunksMs`. Accurate account of Stage 4A's last 5-run medians (art mode appears / first six chunks (historical) / **view ready (primary)** / longest main-thread block) against the approved targets (0.2/0.65/1.0 s; 0.45/0.95/1.3 s; 80 ms native and 300 ms at 6x):
| CPU / orientation | art mode | six chunks | **view ready** | longest block |
|---|---|---|---|---|
| 1x portrait | 168 ms (target 200: met) | 479 | **482 (target 450: MISSED by 32 ms)** | 0 (met) |
| 1x landscape | 164 (met) | 439 | **624 (target 450: MISSED by 174 ms)** | 0 (met) |
| 4x portrait | 566 (target 650: met) | 878 | **896 (target 950: met)** | 198 |
| 4x landscape | 553 (met) | 924 | **1159 (target 950: MISSED by 209 ms)** | 201 |
| 6x portrait | 839 (target 1000: met) | 1169 | **1184 (target 1300: met)** | 322 (target 300: MISSED by 22 ms) |
| 6x landscape | 863 (met) | 1210 | **1436 (target 1300: MISSED by 136 ms)** | 330 (target 300: MISSED by 30 ms) |
**A2 is not complete.** Landscape needs more chunks than portrait (a wider view), which is why it misses most. Run-to-run variation is about +-25%, so these are medians of a noisy machine, not guarantees. No target has been relaxed. Further broad optimisation of the engine and text UI (TECH_BACKLOG 57) is deferred pending separate authorisation. Stage 4A.1 and 4A.2 did not change the rendering path; perf is re-measured at the end of this stage.

**R2 Worker lifecycle.** Reproduced first, with an injectable worker constructor and fake workers: `stopWorker()` called while `startWorker()` was awaiting the worker module import **did not cancel the start**; the continuation then created the whole pool (2 live workers after the scene was left; test failed with "expected 0, got 2"). Fix: a cancellation epoch (`stopWorker()` bumps it and clears the pending start; a start that finds the epoch changed after its await creates nothing and leaves the state alone; the old start's `finally` no longer clears a newer start). Leaving and immediately re-entering starts exactly one pool, and nothing created for the abandoned start survives. 11 new lifecycle tests (`scene_workers.test.ts`): start-up (pool size, one init message each, jobs spread over the least loaded worker, requests wait while starting), cancellation (the reproduction, leave and immediately re-enter, restart after a scene change, double stop), failure (one worker fails and its chunks go to the other, all fail then main-thread bake, module fails to load then main-thread bake), arrivals (duplicate ignored, arrival after leaving harmless).

**4A.1 Camera and orientation** (prototype evaluation settings; `?camera=legacy` restores the old camera exactly, `?camera=uncapped` drops the landscape guard):
- Policy as implemented: portrait keeps the rule of 11; landscape uses 9 on the window height; very small portrait uses 10 only where rule 11 gives a tile under 24 css px and rule 10 gives a larger integer scale. **One guard I added (for your approval):** landscape never exceeds the scale the same device uses in portrait (using the physical screen short side from `screen`, ignored when unknown), otherwise a full-screen phone in landscape would zoom to k=4 (hero 48 css px) and show only 9 tiles tall; capped, it stays at k=3 like portrait. Scale remains an integer everywhere (unit-tested for every case).
- Measured across 13 devices/viewports, both orientations (`art/manifests/stage4a1_matrix_{legacy,orientation}.json`): **portrait is identical to legacy on every standard, large and tablet portrait screen** (byte-identical portrait screenshots to the 4A-0 baseline). Changes only where the legacy rule was wrong: 320x568 @2 portrait k 1 to 2 (hero 18 to 36 css px, 20 x 35.5 tiles to 10 x 17.8), phone landscape inside a browser (844x340 @3: k 2 to 3, hero 24 to 36 css px; 740x320 @3 likewise; 667x310 @2: k 1 to 2). Tablets and full-screen phones in landscape are unchanged (capped to the portrait scale). No hero centre was ever under a control; no buttons overlap; every button is at least 44 css px.
- **Navigational visibility (C7), stated plainly:** where the scale rises, tiles shown fall: phone landscape in a browser 39.6 x 15.9 to 26.4 x 10.6 tiles (844x340), 34.7 x 15 to 23.1 x 10 (740x320), 320x568 portrait 20 x 35.5 to 10 x 17.8. This is the intended trade: the character is back at the portrait size (36 css px instead of 24 or 18) but the player sees roughly a third fewer tiles vertically in landscape (about 10 tiles tall). 568x250 @2 (a small phone in landscape) stays at k=1 because even rule 9 needs 288 css px of height. Whether 10-tile-tall landscape is better than the old zoomed-out view is exactly what needs your phone judgement.
- **A control-overlap defect found and fixed** (CSS only): on 320 css px wide screens the B button overlapped the D-pad's right button (visible in `art/screens/stage4a1/compare_small-portrait_legacy_then_new.png`); below 360 css px the controls are 48 instead of 56 css px (still above 44). No other control change.
- Orientation changes verified in headless Chromium: while walking (existing check), **across a map transition** (outdoors to the inn, rotate inside, same tile), and **with the Start menu open** (rotate, close, same tile, scale back). 8 new smoke checks (218 total, all passing). Camera at map edges and maps smaller than the view are unchanged code paths (the camera clamp and centring are the existing, tested functions); the legacy small-phone view showed the whole 32 x 24 map letterboxed with black bars, which the new rule removes.
- Identical-position screenshots (6 positions x 6 viewports, reduced motion, legacy versus new): portrait 390x664, landscape 664x390 and tablet 1024x768 are byte-identical between the policies (24 of 36 pairs); the 12 that differ are the phone-in-browser landscape (844x340) and the 320x568 portrait: `art/screens/stage4a1/compare_landscape-browser_legacy_then_new.png` and `compare_small-portrait_legacy_then_new.png` (left or top legacy, right or bottom new).
- Not verifiable here: real devices' `screen` size and safe-area insets, the Claude artifact viewer's frame, real browser bars in landscape.

## Results: 4A.2 (touchscreen interactions)
**Implemented (no new content, gameplay, collision or access rule):**
- **Control interception:** the D-pad container no longer takes touches; only its four buttons (and A, B, Start) do. Real touches in all four empty cells and the centre reach the world; a button press sends no tap to the world.
- **Artwork-aware targets** (`src/ui/world/art/targets.ts`, data in `artMaps.ts`): a target is a rectangle on a sprite (in the sprite's own pixels, optionally limited to its opaque pixels) bound to an existing map mark id. The art test map now defines: the inn **doorway and entrance steps** only (40 x 62 px of the 184 x 188 inn sprite), the whole **stall** plus its two merchandise sprites, the **bench** and the **sign**. Resolution order: a person's drawn figure (their tile plus a 20% head allowance), then a target, then the tile (`tapResolve.ts`, pure). A target resolves to the mark's tile; the existing `planTap` then walks to the right neighbour (or onto the door tile) and the existing `interact()` runs, so collision, pathfinding and access rules are exactly the existing ones. Targets are independent of collision (tested: evaluating them changes no solid tile).
- **Feedback:** accepted destination, the existing gold ping (suppressed with reduced motion); blocked terrain or inert decoration (wall, water, well, crates, scarecrow, mill, cottage): a faint still grey mark and no text (no reason is claimed); a person or walkable place with no way to it: grey mark and "No way there"; a person who has left on arrival: "Not there any more"; the same line is not repeated within 1.5 s and successful taps show nothing. Unavailable interactions (nothing to do here, an option that is not allowed and its reason) are already stated truthfully by the existing panels from the engine's own `why`, and are unchanged. **No door lock exists in the game data**, so a locked entrance cannot occur today: the feedback path is generic and unit-tested but cannot be seen in play, and no reason is invented.
- **Movement and cancellation:** `MoveDriver` carries the tapped target's intent; a new tap, held movement, keyboard, A/B, a modal and `cancel()` all drop it (unit-tested); on arrival it is **revalidated** (the thing is still the one in front of the hero, with the existing adjacency-and-facing interaction) and a person who moved is followed by re-planning up to twice, then the walk ends with "Not there any more".
- **Reasons for failed taps:** `explainTap` (spatial layer) reports `invalid | inert | boxed | unreachable`; `planTap` is now a wrapper and is proven equal to it on every tile of the map.

**Distinguishing content gaps from malfunctioning logic.** Inert by design (content gaps, not bugs): mill, cottage, well, crates, scarecrow, river: they have no interaction defined and no interior exists; they stay inert, with only a faint mark. Previously silent defects now fixed: one-tile hitboxes, D-pad dead cells, silent failure.

**Verified with real touch events** (`scripts/touch-verify.mjs`, 68 checks, all passing, in portrait 390x664 and phone-in-browser landscape 844x340; `art/manifests/stage4a2_touch_verify.json`): the inn door panel, arch top, steps and step edge each approach and enter; the roof, chimney, both windows, sign board, flower box and the walls either side of the door do **not** enter and do not move the hero; stall canopy, canopy edge, counter front, counter end and both merchandise sprites approach and open the shop, while the sprite's transparent corner is ordinary ground; bench and sign approach and interact; well, crates, scarecrow, mill, cottage and river are inert with no text; the D-pad cells; camera scrolled (hero moved east) then a stall touch; the far screen edge; a D-pad press, a key press and a new destination each cancel or replace an approach; rotating mid-approach still finishes at the shop; people (body and head, portrait and landscape) approach and start the conversation. The 4A.2 checks that need a physical device or cannot arise in the data: real finger size and accuracy, locked doors (none exist), an unreachable-but-walkable tile (none on these maps; covered by driver unit tests with a fake planner), a person moving while approached (covered by driver and unit tests; the shipped schedules change on the hour).

**Known limitations.** Targets exist only on the mill quarter (the data model is reusable; other maps get none until their art exists); the placeholder Millbrook map has people but no target regions; a tap on decoration shows only a faint mark; the landscape D-pad still covers part of the picture (but no longer blocks taps).

## Verification record for this authorisation (actually run)
typecheck clean; vitest **1029/1029** (988 before this authorisation; +41: 11 worker lifecycle, 10 camera policy, 10 target regions, 5 tap resolution, 8 driver, 1 explainTap equivalence, minus one removed vacuous test); smoke **218/218** (210 before; +8 camera/orientation, walking 59.6-60 fps); `scripts/touch-verify.mjs` **68/68**; reduced-motion shots **byte-identical to the 4A-0 baseline (12/12)**; terrain hashes identical; large-map stress run passes (estimated 96 MB); simulator `sensible_wizard --meta all --runs 12`: 12 runs, 0 crashes (4 old age, 3 dark-lord wins, 3 deaths, 2 founder-lineage wins). Performance: `art/manifests/stage4a2_perf_final.json` below. Regression scenarios as mapped in part 4 section 7 (simulator, smoke, unit tests; still no single runnable UI script).
| CPU / orientation | art mode | view ready (primary) | longest block |
|---|---|---|---|
| 1x portrait | 151 ms (met) | 432 (target 450: met) | 0 (met) |
| 1x landscape | 152 (met) | 611 (**missed**) | 0 (met) |
| 4x portrait | 674 (target 650: **missed by 24 ms**) | 996 (target 950: **missed by 46 ms**) | 240 |
| 4x landscape | 672 (**missed**) | 1410 (**missed**) | 271 |
| 6x portrait | 995 (target 1000: met) | 1397 (target 1300: **missed**) | 413 (target 300: **missed**) |
| 6x landscape | 966 (met) | 1620 (**missed**) | 399 (**missed**) |
This sample is slower than the previous Stage 4A sample (4x portrait view ready 896 ms, 6x longest block 322 ms) although this stage did not change the rendering path; the two are within the machine's run-to-run spread (about +-25%). **A2 is not complete.** All misses above stand; no target has been relaxed.
