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
