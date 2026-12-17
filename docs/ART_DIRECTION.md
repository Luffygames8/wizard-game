# Art direction and asset pipeline

Status: **direction and evaluation only. No artwork has been integrated and no map reconstructed.** The owner is preparing individual asset sheets and will authorise substantial integration afterwards. Companion documents: `docs/ART_STANDARDS.md` (32 px standards and compatibility), `docs/UI_DIRECTION.md` (interface), `docs/reference/` (the two reference images, kept as aesthetic references only).

## 1. The two approved references
`docs/reference/arcane_life_master_style.jpg`: the master visual development sheet (environment mockup, interface mockup, asset strip, character and portrait reference). `docs/reference/millbrook_concept.jpg`: the revised Millbrook gameplay concept (portrait phone, overlay controls).

They are **aesthetic references, not gameplay specifications.** Nothing visible in them creates a mechanic: no party system, no generic character level, no inventory capacity (the sheet shows "12/20"), no illustrative names or classes (Lira, Kael, Eryn), no HP/SP pair. The game keeps its own systems, statistics and interface logic.

### What to preserve
- Rich, handcrafted pixel-art style; consistent lighting (warm light from the upper left, soft shadow lower right) and shading.
- Detailed medieval fantasy architecture: timber-framed plaster and stone, red tile and purple tile roofs, chimneys, shuttered windows, flower boxes, a hanging inn sign.
- Natural environmental colours: deep greens, warm earth paths, grey cobblestone, blue water with lily pads.
- Expressive illustrated portraits for important recurring characters only (portraits remain for key characters; ordinary people are sprites).
- Distinctive 32x48 character sprites with a clear silhouette per role.
- Detailed 32x32 item icons.
- Forest-green, parchment and antique-gold interface artwork with decorative borders and corners.

## 2. Millbrook environmental direction
Millbrook should read as a modest, welcoming, lived-in starting settlement with a recognisable identity. From the concept, keep: the **watermill with its stream and small falls**, timber-framed houses, the **recognisable inn** (hanging bed sign, lit windows, steps), the **market** (striped stalls), the **communal well** in a cobbled square with flower beds, kitchen gardens and fields, wooden fences, trees, benches, signposts, lamp posts with banners, barrels and crates, connecting dirt and cobblestone paths, villagers with distinct sprites, and the transparent overlay controls.

It is a **visual target, not a map blueprint.** Rules for the real environment:
- One consistent top-down three-quarter perspective; one tile size (32 px) and consistent character-to-tile proportions (a 32x48 person is one cell wide and one and a half tall).
- Slightly lower density of decorative objects than the concept; clearly recognisable walkable areas; collision boundaries obvious from the art (a hedge, a fence and a wall always block; a path never does).
- Not every building is enterable. Enterable: the inn (and, later, others that have a purpose). Others are scenery with a footprint.
- A scrolling camera that follows the player; the whole settlement is never shown at once; portrait and landscape both supported (the renderer already fills the window at an integer scale).
- The concept image is never used as a static map background. The world stays constructed from reusable tiles, sprites, objects and validated map content.
- Existing gameplay anchors carry over: the market stall, the inn door and bed, the bench, the sign, the three road exits, the four NPC schedules. Reconstruction must keep `docs/SPATIAL_PROTOTYPE.md` behaviour and all spatial tests green.

Suggested composition when the map is rebuilt (from the concept): watermill and stream at the north-west; the inn and market on the east side of a central cobbled square with the well; a village green and bench near trees; gardens and fields south-west; a south road leaving through a signpost; paths leading north and east. The current map is 32x22 cells; a larger map (roughly 48x40) is expected, which is where the large-map rendering backlog item (section 5) applies.

## 3. Generated artwork is raw material, not finished assets
Analysis of the two reference files (863x1822 and 1448x1086, 3-4 MB PNG each): thousands of distinct colours and **no consistent pixel period**. They are pixel-art-styled raster images, not true pixel grids at a clean integer scale. So sheets derived from them must be processed before use:
1. **Crop and separate:** one asset per cell (tile, object, sprite frame, icon, UI piece) with a recorded source rectangle.
2. **Re-grid:** resample to the target native resolution (32x32 tiles, 32x48 sprites, 32x32 icons) with a method that preserves hard pixel edges, then verify there is no residual smoothing.
3. **Palette:** quantise to a shared master palette (about 48-64 colours for the world, a small separate one for the UI), so assets from different sheets match.
4. **Transparency:** remove backgrounds, no halos, hard alpha only.
5. **Tiles:** correct edges for seamless repetition; build transition sets (grass-to-path, path-to-cobble, grass-to-water, cliff edges) with a documented autotile rule.
6. **Animation:** align frames to a common feet-anchor and bounding box; idle plus a two-frame walk cycle in four directions.
7. **Review:** every processed asset is checked against the reference on a contact sheet before it is accepted. Not every generated asset will be usable; some are redrawn.

## 4. Proposed asset pipeline (design; implemented only after the sheets arrive and integration is authorised)
- **Source and processed folders:** `art/source/` (originals, never edited), `art/processed/` (aligned PNGs per asset), `art/manifest/*.json` (one entry per asset: id, source file and rectangle, size, anchor, footprint, frames, palette, status, provenance). Only processed PNGs and the generated atlases ship; the references and sources stay out of the build.
- **Manifest validated by zod** like all content (new content types `artTileset`, `artSprite`, `artObject`, `artIcon`, `artUi`), with tests that every referenced file exists, sizes match the declared grid, alpha is hard, the palette is respected and ids are unique.
- **A small build script** (`scripts/art/`) packs processed PNGs into atlases (at most 2048x2048) and emits a frame table. It needs an image library for processing (`sharp` or a pure-JS PNG library); that is a new dependency and needs the owner's go-ahead when the time comes. Packing and validation are deterministic and covered by tests.
- **Renderer integration (Canvas 2D stays):** a `TileAtlas` and `SpriteSheet` loader replaces the procedural drawers piece by piece; anything without art keeps its placeholder. Tiles come from the atlas with an autotile resolver driven by the ASCII map; **objects are not tiles**: a `scenery` mark type with a sprite id, a depth anchor and an explicit collision footprint (so a roof overhangs but only the wall blocks); characters are drawn feet-anchored and depth-sorted by row; building roofs fade or lift when the hero is behind them if needed. The logical camera and integer scale already work at `tilePx = 32`. Whole-map pre-rendering switches to per-visible-tile drawing or chunk caches when a map is large (technical backlog, to be done only when needed).
- **UI integration:** `border-image` 9-slice frames and tileable textures in the existing `rpg` components replace the CSS-only borders, so every screen changes at once; item icons come from one icon atlas with the existing category fallbacks; portraits are individual 192-256 px images keyed by character id with the placeholder as fallback. React and CSS keep layout, responsiveness and interaction; artwork supplies the identity. No attempt is made to reproduce the references in CSS and no bulk of procedural replacement art is generated.
- **Provenance and rights:** each manifest entry records how the asset was made (generated, drawn, or edited from a generated source), the tool, the date and who processed it, so the project can later answer where every pixel came from. Rights and permitted use of generated material are the owner's responsibility and should be confirmed before release.
- **Budget:** the single-file phone build inlines assets, so the Millbrook set (terrain, objects, six sprite sheets, icons, UI frames) should stay well under 1 MB after palette quantisation; the full game uses hashed files.

## 5. Evaluation summary
| Question | Answer |
|---|---|
| Can the references be used directly? | No: not on a clean pixel grid and not separated. They guide style and layout only. |
| Does the renderer need a rewrite? | No. Canvas 2D, integer scaling, camera, depth sorting and the fallback structure stay. It gains atlas/sheet loading, an autotile resolver and a scenery mark type. |
| Does gameplay change? | No. Collision, schedules, saves, `RunState` and the simulator are untouched; art only changes `tilePx` and the drawers. |
| Performance? | Fine at the logical resolution (0.1-0.3 ms per frame today, about 1 ms expected at 32 px). The only scaling risk is whole-map pre-rendering for large maps (backlog). |
| What is needed from the owner? | The processed or raw asset sheets; confirmation of the master palette approach; approval of an image-processing dependency; authorisation to integrate. |

## 6. Owner decisions on the pipeline (approved in principle; integration is NOT yet authorised)
- **Dependency:** Sharp (or an equivalent) is approved as a **development-time** asset-processing dependency only (`devDependencies`, used by `scripts/art/`, never imported from `src/`), so the mobile game gains no runtime dependency. The workflow must be reusable for future collections (a command that takes a source sheet and a manifest and produces processed PNGs, atlases and frame tables, idempotently). Original source images are kept separately and are never edited.
- **Palette:** no rigid 48 to 64 colour cap. A **shared core palette** with consistent colour families (terrain, vegetation, architecture, environmental objects), **extended** for character sprites, clothing and equipment, magical effects, item icons, regional environments and character portraits. The UI uses a more restrictive forest-green, parchment, antique-gold and brown palette. Quality and consistency come first; artwork is not quantised so hard that shading, texture or detail is lost.
- **Provenance classes** recorded per asset: `generated` (original generated artwork), `processed` (a generated source cropped, re-gridded, cleaned or recoloured by the pipeline), `redrawn` (manually redrawn or corrected), `third-party` (with its licence). **No assets are extracted from existing commercial games.** Licensing considerations needing review before release are listed in section 8.
- **First integration test (when authorised):** a small representative collection to judge the artwork inside the real game, not on a sheet: grass; dirt path and transitions; cobblestone; river water and banks; one tree; one timber-framed building; one character sprite; one inventory icon; one decorative UI frame. It validates pixel alignment, transparency, scaling, seamless transitions, layering, character proportions, atlas handling, UI artwork and performance, before any large library is produced or integrated. Some assets will need manual correction or redrawing rather than automated processing alone.
- **Standing rule:** the objective is the visual quality of the approved references through reusable, maintainable production assets, not a lower-quality approximation because it is easier to automate.

## 7. Palette reduction study (preliminary, on crops of the approved references)
`docs/reference/palette_study.png`: six crops (inn facade, watermill and stream, cobblestones and well, foliage, a character, the parchment UI) as the original followed by median-cut reductions to 16, 32, 64, 128 and 256 colours with no dithering. Mean perceptual error (CIELAB distance, lower is better; about 2 is barely noticeable, above 6 is clear):

| crop | 16 | 32 | 64 | 128 | 256 |
|---|---|---|---|---|---|
| inn facade | 16.7 | 11.4 | 8.2 | 6.7 | 5.2 |
| watermill and water | 19.6 | 12.7 | 8.5 | 6.6 | 5.2 |
| cobblestone and well | 10.8 | 8.6 | 6.3 | 5.0 | 3.8 |
| foliage | 17.1 | 10.9 | 8.2 | 6.9 | 5.7 |
| character | 8.9 | 6.8 | 5.1 | 4.2 | 3.2 |
| UI (parchment) | 7.8 | 6.7 | 5.8 | 4.5 | 3.5 |

Reading it against the images: **16 colours visibly destroys water, foliage and portraits; 32 flattens shading and loses highlights; 64 is acceptable for a single building or tree but starts to lose texture across a whole scene; 128 is nearly indistinguishable; 256 is effectively the original.** The reference crops are generated and noisy, so a properly re-gridded native asset has far fewer distinct colours than the numbers imply; this study therefore says what a *shared* palette must cover, not what each asset needs. Working conclusions to confirm in the integration test: a shared environmental core of roughly 96 to 160 colours organised in families (not one global cap), character sprites about 32 to 48 colours each drawn from the core plus role-specific ramps, item icons and portraits with their own extended ramps, UI about 40 to 64. Evaluate by building the palette from the representative collection (clustering in a perceptual space per family, keeping explicit shadow/mid/highlight ramps) and comparing in-game against the references, not by a target count. Method limits: a median-cut per crop on non-native pixels is a rough proxy.

## 8. Licensing considerations to review before release
- **Generated artwork:** the rights, permitted commercial use and any terms of the generating tool or service are the owner's to confirm; the manifest records the tool and date of each generation so the answer can be audited. If any asset is redrawn from a generated source, record it as `redrawn` with its source.
- **Likeness to existing games:** the styling is deliberately generic; screen the final set for resemblance to specific commercial games and remove anything too close. No commercial-game assets are extracted or imported.
- **Fonts:** Pixelify Sans and Atkinson Hyperlegible are OFL (see `THIRD_PARTY_NOTICES.md`).
- **Dependencies:** the image-processing library's licence goes into the notices file when added.
- **Reference images in `docs/reference/`** are kept as internal aesthetic references and must not ship in the build.

## 9. Master environmental art direction (owner-approved; documentation only, not implemented)

The owner approved `docs/reference/millbrook_master_composition.png` as the **master settlement composition reference for Millbrook and the foundational environmental direction for the Heartlands.** It is a visual reference. It does **not** establish exact map dimensions, camera zoom, collision footprints or the extent of Millbrook. Where this section and sections 1-8 differ, this section wins.

### 9.1 Visual direction (requirements)
- Elevated orthographic top-down RPG perspective.
- Compact buildings with prominent rooftops and proportionally reduced visible facades.
- Rich, detailed medieval fantasy pixel artwork.
- Structured, interconnected, easily navigable roads; continuous paths leading directly to accessible entrances.
- Natural environmental variation.
- Consistent character, architectural and object proportions.
- Individually recognisable environmental objects.
- Regional artistic diversity within global visual standards.

### 9.2 Millbrook-specific requirements
- Circular cobblestone pedestrian plaza with a central stone fountain surrounded by flowers.
- A continuous dirt road around the whole plaza circumference, of consistent width and with unobstructed circulation.
- Market stalls positioned **outside** the circular dirt road.
- Blue-roofed inn; riverside watermill with an appropriately oriented, nearly edge-on waterwheel.
- Natural riverbanks and a wooden bridge; residential cottages, orchards, gardens and farmland; connected pedestrian routes.

### 9.3 Standing rule
The world is assembled from validated reusable sprites, intentional variants and modular terrain, to the integrity standards in `docs/ART_STANDARDS.md` section 7. Static composite sprites are acceptable when deliberately constructed and individually validated. Visual quality is never sacrificed solely to simplify automation. A complete generated image is never used as a map background (unchanged).

### 9.4 Where the current build differs from the master reference (assessment; details in `docs/VISUAL_REFINEMENT_ASSESSMENT.md`, part 2)
Buildings are drawn as near-frontal elevations with large facades (the reference shows roof-dominant, compact buildings); the waterwheel is face-on and large (the reference shows it nearly edge-on against the building's side); characters are 32x48 at about a quarter of a cottage's height (the reference characters are small and chunky relative to buildings and read at a similar density); stalls and trees are frontal; the plaza is a rectilinear stone area (the reference is a circle with a ring road); the river is blue with soft banks (the reference is turquoise with a continuous rock edge). None of this has been changed.

## 10. Owner decisions after the master environmental assessment (recorded; none implemented)

1. **Global architectural perspective.** The elevated, compact, roof-dominant perspective is a **permanent global standard for all regions and settlements**. Regional architecture, materials, colours and identities stay distinct. Affected buildings are regenerated or redrawn **progressively**; the whole collection is not regenerated before a representative production set has been validated. All existing original artwork is preserved.
2. **Camera.** Configuration B and the existing integer-scale behaviour are retained **provisionally**; coverage is not permanently locked. The scaling discontinuity on small devices (see `docs/VISUAL_REFINEMENT_ASSESSMENT.md` part 3) is to be investigated. The possibility of future optional camera zoom settings is preserved, not implemented.
3. **Pixel density.** Production standard: **one art pixel per logical pixel, 32x32 logical terrain tiles**, consistent effective density across terrain, buildings, characters, vegetation and objects. Non-conforming existing assets may stay in the prototype while replacements are evaluated.
4. **Character proportions.** Sprite-cell size and visible size are different things. **Verified against the current asset: the hero cell is 32x48 and the visible figure is 36 px tall (37 in two west/east frames) and 18-19 px wide, with 11 px of transparent margin above and the feet on row 46.** The figure is not 48 px tall. Comparison candidates for visible height: 36 (current), 41 (preferred for evaluation, **not approved**), 47. NPCs follow the same underlying proportional standard with intentional variation for age, race, stature and other characteristics. The character is not resized yet.
5. **Circular plaza.** A true circular terrain primitive is approved. Fountain, surrounding flowerbed, cobblestone plaza and outer dirt ring road have **independently configurable dimensions**. The ring road keeps a consistent width and is continuously traversable all the way round; market stalls and furnishings stay outside the pedestrian circulation route. Both visual geometry and actual walkability are validated. The terrain system is designed for reuse elsewhere without implementing unrelated future features.
6. **Representative benchmark.** The direction of a **new standalone benchmark map** is approved; the Phase 3 mill quarter (`millbrook_mill`) is preserved for regression and visual comparison. The benchmark is not built yet.
7. **Asset quality control.** Technical and artistic acceptance are separate (see `docs/ART_STANDARDS.md` section 8). Automated validation covers measurable technical properties; human visual approval is required for identity, mechanical coherence, perspective, consistency, proportions and malformed details. Passing automation is not artistic approval.
8. **Development sequence.** Foundation stages 4A, 4B and 4C (see `docs/DIRECTION_PLAN.md` and the assessment, part 3). Production artwork, the benchmark map and settlement reconstruction are separate authorisations.
9. **Authorisation.** Documentation and planning only. The owner's physical phone review of Phase 3 is pending. No implementation until the owner authorises a stage.
