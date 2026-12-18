---
name: arcane-terrain-production
description: Use when producing, processing or validating Arcane Life terrain textures and shoreline art (grass, dirt, stone, soil, water, banks): extracting tiles from a generated sheet, fixing seams, matching tone, checking repetition, packing the terrain atlas, or adding terrain materials, transitions or variants to the baker. Also for checking a new terrain collection such as the T5 water sheet.
---

# Terrain production and validation

## Standards (do not copy; read)
`tools/assets/standards.json` (tile 32 px, seam limits, tone family 6%), `docs/ART_STANDARDS.md` sections 7-8, `docs/TERRAIN_ART_SPEC.md` (what the generator is asked for), `docs/VISUAL_REFINEMENT_PHASE3.md` (how Phase 3 handled T1-T6 and what failed: wide-band seam cuts repeat half a tile).

## Pipeline (existing, extend rather than replace)
`tools/assets/terrain.mjs` (per-cell grid fit, block-median extraction, seam repair, grading) then `terrain_pack.mjs` (tone match, reject bad seams, truecolor atlas `src/art/millbrook/terrain.png`) then `terrain_sheets.mjs` (repeat sheets). Never write under `art/source`.

## Validate a collection (the T5 water run is the reference case)
1. `node tools/assets/check.mjs source <sheetId> <cols> <rows>`: hash, size, whole-pixel cells.
2. `node tools/assets/check.mjs cells <sheet.png> <cols> <rows>` and `grid <crop.png>`: tile boundaries (butted tiles are found from edge energy) and the logical pixel block size. A non-integer enlargement (the generator's habit) is reported, not hidden.
3. After extraction: `seams art/processed/t/<tiles>.png`, `palette <a.png> <b.png>` for family tone, `alpha <png> opaque` (tiles are fully opaque).
4. Previews to look at: `preview-repeat <tile.png> 6 4 out.png` (seam marks on) and `compare <before> <after> out.png`.
5. `node tools/assets/check.mjs validate-t5` shows the full run and writes `art/manifests/validation_t5_water.json` plus `art/contact/validation_t5/`.
6. Rebuild and verify: `node tools/assets/terrain.mjs && node tools/assets/terrain_pack.mjs`, then `npx vitest run src/tools src/ui/world/art` and `node tools/assets/check.mjs all`.

## Rules learned the hard way
- A tile is accepted on its worst axis; reject below `seams.reject`. A ramp repairs a colour step without moving structure; wide min-error cuts duplicate half the tile.
- Variants of one material must be tone matched (gain only) before zone selection or a zone change shows as a tone edge.
- Water: separate the stationary bed and depth colouring from the moving surface; the four deep and four shallow textures are variants, not animation frames.
- Keyed decals (magenta background) must be despilled: edge pixels with magenta spill are a known finding (`tools/assets/known_issues.json`).
- Terrain looks are judged by the owner; automation only proves seams, density, alpha and tone.
