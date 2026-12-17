# Pixel-art standards: compatibility evaluation and proposed pipeline

Status: **evaluation and proposal only; no art has been produced.** The owner approved moving toward **32x32 source tiles** and will supply visual references for Millbrook and other environments before any asset production. Nothing here changes gameplay, saves or the simulator.

## 1. Proposed standards (starting points, not rigid rules)
| Asset | Source size | Notes |
|---|---|---|
| Terrain tile | 32x32 | seamless variants and edge/transition pieces |
| Player and ordinary NPC | about 32x48, 4 directions x (idle + 2 walk frames) | anchored at the feet; taller than one cell |
| Item icon | 32x32 | shown 1x (32 css px) or 2x (64) in lists and detail panes |
| Portrait | 192x192 or 256x256 | shown at an integer factor or fitted at 1x |
| Building | multi-tile (e.g. 4x3 cells of 32 px = 128x96, plus roof overhang) | one sprite, with a smaller collision footprint |
| Tall or special objects, large creatures | variable | declared with their own footprint |
| UI frame pieces | 16x16 corners/edges for 9-slice, textures 32x32 tileable | scaled by whole numbers only |

## 2. Compatibility with the existing architecture
- **Gameplay grid and collision are independent of art size.** The spatial system works in cells (maps are ASCII grids of cells; collision is per cell; NPC places are cell coordinates). Only the renderer knows pixels, via `tilePx` in `world/config.ts` (16 today). Changing the art to 32 px changes `tilePx` and the drawers, nothing in `src/systems/spatial`, `RunState` or saves. An asset's footprint (what blocks movement) is declared in map content, never inferred from sprite size. A 32x48 sprite occupies one cell and simply draws one cell-height above it.
- **Camera and integer scaling hold.** `fitViewport` picks the largest whole-number scale that shows at least `minTilesShort` cells across the shorter side. With 32 px tiles on an iPhone portrait (1170 device px wide) that gives scale 3, 12 tiles across, a 32 css px tile: the same on-screen composition as today (16 px at scale 6), with four times the detail. Android at dpr 2.625 gets scale 2 (a 24 css px tile); `minTilesShort` can be tuned. Portrait and landscape keep working, because the window, not the art, decides how many cells show.
- **Mobile performance is fine at the logical resolution.** The canvas holds the logical picture (about 390x660 for 32 px tiles on a phone, about 260k pixels, four times today's 65k) and the browser scales it by a whole number. Measured draw cost today is 0.1-0.3 ms; expect roughly 1 ms. The pre-rendered whole-map layer is the one thing that does **not** scale: a 32x22-cell map at 32 px is 1024x704 (fine) but a 100x100-cell region would be a 10-megapixel layer (about 40 MB). Before maps grow, draw visible tiles from the atlas each frame (about 250 draws) or cache chunks.
- **Sprites versus depth.** Actors are already sorted by row. Buildings and trees taller than their footprint need the same: a `scenery` mark type with a sprite id and the cell footprint, drawn in row order, so a hero walks behind a roof but in front of a doorstep.
- **Procedural placeholders become fallbacks.** Tilesets, sprites and marks are drawn in code today. The art path adds, per tileset, an atlas image plus a validated frame table; any tile or sprite without art keeps its placeholder, so art can arrive piece by piece.

## 3. Pipeline
- Source files: PNG, no antialiasing, no scaling, indexed or small palette where practical; one atlas per tileset (at most 2048x2048), one sheet per character class of sprite. Frame tables as JSON validated by zod (new fields on the `tileset` content type plus a `spriteSheet` type). Loaded as hashed assets; the single-file phone build inlines them, so total size matters (budget: the whole Millbrook set well under 1 MB).
- Rendering: `image-rendering: pixelated`, integer device-pixel scale, half-pixel camera offsets never.
- UI art: 9-slice frames (`border-image`) and tileable textures replace the CSS-only borders and gradients, in the existing `rpg` components, so the whole interface changes without touching any screen. UI scale is a whole number of device pixels chosen from the screen like the world's.
- Fonts are already local (see `THIRD_PARTY_NOTICES.md`).

## 4. Decisions to confirm before production
1. The 32 px grid for terrain, with 32x48 characters (one cell wide, one and a half tall): confirmed in principle by the owner.
2. A small first representative Millbrook set: a handful of terrain tiles with transitions, one house and the inn exterior, a tree, a fence, water edge, a market stall, a bench, the hero and four NPCs (walk cycles), a dozen item icons, menu icons, UI frame pieces. **Waiting on your visual references.**
3. Whether to generate art by hand-tooling or from your generated references (cleanup to a fixed palette and grid): the pipeline above is the same either way.


## 5. Owner clarifications
- **No static backgrounds.** Complete generated gameplay screenshots are never used as map backgrounds. The world stays constructed from reusable tiles, sprites, objects and validated map content; references inform the style, and the art is cut into tiles and sprites.
- **Large-map rendering and chunk caching stay in the technical backlog**, to be done only when a map actually needs them.
- **Next art step:** the owner supplies representative references for Millbrook's environment, interiors, character sprites and contextual interfaces; a cohesive reusable art direction is derived from them before any asset production.


## 6. Master visual reference (owner, after Step 5)
Two reference images are now part of the repository (`docs/reference/`): the master visual development sheet and the revised Millbrook concept. Their consequences for this document: the 32x32 terrain, 32x48 sprite and 32x32 icon standards are confirmed by the sheet's own asset strip; portraits stay for important recurring characters; the references are style targets, not specifications (no party, generic level, inventory capacity or illustrative names); and generated sheets are raw material that must be cropped, re-gridded, palette-quantised and cleaned before use. The full direction, the Millbrook rules and the asset pipeline design are in `docs/ART_DIRECTION.md`.

## 7. Permanent asset integrity standards (owner-approved, apply to every asset and map from now on)

Every item is a requirement for acceptance, and each needs an automated or visual check named in the production roadmap before artwork is mass-produced. Never trade visual quality for easier automation: an asset that fails a check is classed for correction, not silently accepted or silently dropped.
1. **Native pixel-grid registration.** An asset's art pixels land on whole logical pixels; no sub-pixel placement, rotation or non-integer scaling at runtime. Source sheets that do not sit on an integer grid are re-registered in the pipeline (block-median extraction, as in Phase 3), never resampled with smoothing.
2. **Consistent pixel density and perspective.** One art pixel equals one logical pixel for terrain, objects and characters, and all share the camera angle in `docs/ART_DIRECTION.md` section 9. A collection that arrives at a different density is regenerated or reconciled before use; mixed density is a recorded defect.
3. **Individual asset readability.** Each object is recognisable on its own at gameplay scale on a phone.
4. **No unintended stretching or distortion.** Scale factors are recorded in the manifest and are integer or deliberately chosen per asset; no non-uniform scaling.
5. **Transparency and edge quality.** Binary alpha for sprites, no matte fringe or halo, clean one-pixel outlines.
6. **Animation registration and stability.** Frames share an anchor and a pivot; a loop does not jitter, drift or change silhouette without intent.
7. **Object anchoring and depth sorting.** Bottom-centre anchor on the base row; sort by tile row of the base; tall things never hide a character standing beside them.
8. **Collision footprint independence.** Collision comes from the map's characters, never from art; tests assert every footprint is blocked and no blocked tile is bare.
9. **Modular connectivity.** Road, plaza, bank and wall pieces connect at every junction, corner and end without gaps, overlaps or width changes.
10. **Terrain seamlessness.** Every repeating texture passes the seam metric and the repeat sheet; transitions are generated, never abrupt.
11. **Visual regression at actual gameplay scale.** Identical-camera screenshots (portrait and landscape, fixed positions) before and after every art change, reviewed at the real device scale, not only zoomed.
Static composite sprites (a building with its decor baked in, a stall with goods) are acceptable when deliberately constructed and individually validated against 1-11.

## 8. Technical and artistic acceptance are separate (owner decision)

**Technical acceptance (automated, measurable; a failure blocks the asset):** native-grid registration and integer density (1 art pixel = 1 logical pixel, 32x32 logical tiles); dimensions within the allowed set and recorded scale; binary alpha, no matte fringe or stray pixels; anchor and pivot present and bottom-centre; animation frames registered to one pivot with a stable bounding box; seam and wrap metrics for repeating textures; modular connectivity of road, plaza, bank and wall pieces; collision footprint independent of art and matching the map; palette and tone-family checks; identical-camera regression diffs at gameplay scale within the allowed difference.

**Artistic acceptance (human, by the owner; automation cannot grant it):** object identity (it reads as what it is), mechanical coherence (a wheel, door, stall or bridge looks like it works), perspective against the global standard, artistic and regional consistency, proportions between character, architecture and objects, and malformed or incoherent details.

**Rule:** an asset is *technically passed* when the checks are green and *approved* only after the owner's visual review. Reports must say which of the two is meant, and never describe a technically passed asset as approved.
