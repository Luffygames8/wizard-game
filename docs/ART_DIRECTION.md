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
