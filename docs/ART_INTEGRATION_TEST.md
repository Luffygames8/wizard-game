# Representative artwork integration test: report

Authorised by the owner (sharp and the asset scripts approved). Branch `claude/spatial-prototype`; nothing merged into stable. Scope kept to a representative set; no full Millbrook reconstruction.

## 1. Sources and provenance
Six generated sheets, preserved unchanged and read-only in `art/source/` (hash, size, format in `art/manifests/sources.json`, produced by `tools/assets/inspect.mjs`): terrain 1536x1024, architecture 1448x1086, vegetation 1536x1024, objects 1774x887, structures 1536x1024, character 887x1774. All PNG RGBA, provenance class `generated`, `verified: false`.
**Findings that matter**
- The alpha channel is not a clean cut-out: content sits at 248-253 (never 255), background at 0-2, with a halo of partial values whose colour is a red/pink matte. Usable only with a hard threshold plus colour sampled from confident pixels only (what `resizeArea` does). Alpha is never trusted as-is.
- The terrain sheet has no transparency at all: tiles sit on a blurred coloured background and carry a generated dashed frame ~5 px inside each tile; the frame is cropped away.
- No native pixel grid exists: periodicity scores are weak (character 0.12, house 0.03). The art is soft pseudo-pixel-art, so area resampling (not grid snapping) is the honest method.
- The sheets were generated at different scales. Intrinsic pixel size is roughly: terrain ~4.4 source px per art pixel, character ~7, buildings ~3.5, objects ~3.5, trees ~6.6. At believable real-world proportions this gives rendered pixel sizes of about 1 (terrain, hero, props), 2 (buildings) and 2-4 (trees). This "mixel" difference is visible but, in practice, pleasant.

## 2. Pipeline (reusable)
`node tools/assets/build.mjs [--colours 128] [--sharpen 0.4]`, driven by `art/manifests/assets.json` (id, sheet, rect, scale, kind, group, footprint, layer). Steps: crop, trim to alpha box, mask-aware area downscale (shape = coverage of alpha >= 128, colour only from alpha >= 224), light sharpen, optional seamless cross-fade (tiles), median-cut palette reduction of each atlas (env 128 colours, hero 96; no dither), shelf-packed atlas with 1 px gaps, frame table JSON (anchor, layer, footprint, group, animations), contact sheets and original-vs-processed comparison sheets (`art/contact/`), per-asset report (`art/manifests/report.json`). Deterministic, no randomness. Outputs: `art/processed/*.png` (unquantised), `src/art/millbrook/{env,hero}.{png,json}`.
World scale ladder (art px per source px, in the manifest): terrain tile 0.227 (to 32x32), hero 0.124 (figure ~36 px in a 32x48 cell), buildings 0.58-0.60, trees 0.36-0.40, props 0.21-0.34.

## 3. Processed assets (88; production sizes)
Ground (15): grass x4, grass+flowers x3, dirt, cobble x3, water x2, shallow water, lilies: all 32x32. Transitions (11): dirt patch, path cross/corner/T/vertical/curve, bank x4: 32x32. Buildings: inn 184x188, cottage 141x149, mill 150x183, mill body (no wheel) 150x183, stall 73x64. Mill wheel frames x8: ~71x73. Bridges: wood 100x52, stone 72x40. Trees: oak 73x88, medium 46x66, birch 35x69, apple 42x60. Bushes x5 (62x47 down to 28x22), flowers/tuft x5 (~22x21). Props x21: fence 30x13, long fence 35x10, post 6x20, bench 39x28, signposts 26x34/26x38, lamp 12x43, well 37x46, barrels, crates, haystack, scarecrow 34x41, rocks, notice board, trough, wheelbarrow. Hero: 12 frames, all 32x48. Contact sheets: `art/contact/{terrain,buildings,nature,props,hero,mill_wheel}.png`.

## 4. Original versus processed
`art/contact/compare_{buildings,nature,terrain,props,hero}.png` (original left, processed right, same display size). Result: buildings, trees, props and the hero keep their shapes, outlines and colour at 128 colours; terrain keeps texture. Softness is reduced by the sharpen step; no halo remains (tested).

## 5. Automatic versus manual
- Fully automatic and good: all terrain base tiles, all sprites, the hero (all 12 frames, one shared scale).
- Needed a decision, not redrawing: grass/dirt/water seams (cross-fade seamless fix works for grass 0.41 to 0.80 and dirt 0.38 to 1.13 on the seam score, but worsens structured cobble, so cobble is left alone).
- Supplied transition tiles cover one case each (cross, corner, T, straight, curve); roads here are 2 wide and the plaza and river need every case. They are processed and in the atlas but the game generates transitions instead (see 6). **Recommendation: regenerate a complete 47-case set for grass/dirt, grass/cobble and grass/water if hand-authored transitions are wanted.**
- Hero: the three-frame walks are coherent in all four directions (tested: feet on one baseline, torso within 1.5 px, proportions stable, step frames differ). The north step frames are subtle but distinct. Walking uses idle, A, idle, B at 70 ms per frame.
- Mill wheel: the eight supplied frames have steady size and centre (IoU 0.95-0.99) but the perspective tilt drifts between frames, so the wheel reads as slightly wobbling. Used animated at 150 ms; a static wheel (`mill`, baked) is kept in the atlas as the fallback. **Recommendation: regenerate a true rotation strip with a consistent camera.**

## 6. In-game integration
Presentation only; RunState, the spatial system, collision and saves are untouched. New, in `src/ui/world/art/`: `atlas.ts` (loading with null fallback), `artMaps.ts` (ground per tile character, sprite placements, tile overrides), `ground.ts` (ground bake), `scene.ts` (layers and sorting), renderer hooks in `canvasRenderer.ts`.
- **Ground** is baked once per map from five seamless textures. Higher grounds (water over stone over path over grass) spread a few noisy pixels into neighbours with a one-pixel outline, mud bank and foam, so every transition is seamless for any layout. Two water frames swap every 650 ms. Soft grass patches break up repetition.
- **Layers:** ground, decals (flowers, bridge deck), then objects and the hero sorted by the y of their feet (walk behind roofs and trees, in front of them when south), then overhead.
- **Collision** is the map's own characters. A new standalone map `millbrook_mill` (32x24, new optional map flag `standalone`, validated from its own spawn) holds an inn with a working door and bed, cottage, watermill by a river with a bridge, market square with the stall (existing merchant panel), bench, signpost, well, fenced garden. Tests assert every sprite stands on genuinely blocked tiles and that no blocked non-water tile lacks a sprite (no invisible walls). The ordinary Millbrook map and its tests are unchanged.
- **Tile size** is 32 for art maps (logical picture ~390x664 at 3x on an iPhone), 16 for placeholder maps; the renderer switches per map and falls back to placeholders if the artwork cannot load (blocked-image smoke test).
- Entry: Title button "Art integration test (Millbrook mill quarter)" (development builds and the prototype artifact).

## 7. Performance (headless Chromium, mobile emulation, CPU throttle)
Frame timing walking continuously 10 s: **60 fps, p95 16.8 ms, no long frames at 1x, 4x or 6x CPU on both iPhone 13 (390x844) and Android (360x740)**, for both placeholder and art scenes. Draw time (art): p50 0.1/0.4/0.4-0.9 ms, p95 0.2/1.0/1.4-1.7 ms, worst frame 5.6-7.6 ms at 1x/4x/6x. Idle redraw stays low. One-time cost: baking the map ground and loading the atlases takes about 0.4 s at native speed, 1.4 s at 4x and 2.1 s at 6x throttle from tapping the button to the first art frame. Atlases: env 512x561 (124 KB), hero 128x197 (5 KB).

## 8. Visual assessment
Environmental richness and crispness: high; the result is close to the Millbrook concept in feel. Terrain seams: none visible. Colour cohesion across sheets: good, the greens and wood tones agree. Character-to-building proportions: believable (door taller than hero). Transparency artifacts: none after processing. Readability on a phone: good at 12 tiles across, props are small but legible. Weaknesses: trees and buildings carry chunkier pixels than the terrain and hero (about 2x); the supplied dirt is a flat orange compared with the references; map edges of trees are a hard wall; the wheel wobbles; the stall and several props are small against the hero (rescaled once already).

## 9. Known limitations / needs further work
Complete transition set (regenerate); wheel rotation strip (regenerate); NPC sprites (none supplied, the art map has no NPCs); additional character variants and equipment layers (the hero cell and baseline conventions are ready for them); no interior art (the inn interior still uses placeholders); dirt colour; the bake runs on the main thread at load (an up-front cost on slow phones; a precomputed or worker bake is a straightforward later optimisation); map shorter than the view on very tall screens is centred with a dark margin.

## 10. Recommendation for full Millbrook reconstruction
The pipeline and renderer are viable: proceed, in this order: (1) regenerate the transition set and the wheel strip, and generate NPC and interior sheets at the same scale ladder; (2) decide the mixel policy (recommended: regenerate trees and buildings at the same pixel size as terrain, or accept the current look); (3) rebuild Millbrook's real map layout with art props, converting the placeholder tile characters to ground and footprint data; (4) add an NPC sprite path and character layers to the hero cell; (5) precompute the ground bake. Keep per-asset scale in the manifest so a regenerated sheet only changes one number.
