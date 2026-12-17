# Visual Refinement Phase 3: Coordinated Terrain Integration

Branch `claude/spatial-prototype` (never merged to stable). Scope: process and integrate the six owner-supplied terrain collections (T1 grass, T2 dirt,
T3 stone, T4 soil, T5 water, T6 riverbanks) into the 32x24 mill quarter. No NPC, interior, expansion or gameplay work was started.

## 1. Independent validation of the supplied sheets (`art/manifests/terrain_findings.json`, `terrain_report.json`)

The generator specs were not trusted; every cell was analysed on its own (`tools/assets/terrain.mjs`).

| Sheet | Size | Grid | Cell px | Art px per tile (used; best-fit search range in findings) | Notes |
|---|---|---|---|---|---|
| T1 grass | 1448x1086 RGB | 8x6 | 181 (integer) | 30 | strong block fit (6.03 px blocks); decals on flat magenta |
| T2 dirt | 1774x887 RGB | 6x3 | 295.67 | 48 | non-integer cells |
| T3 stone | 1774x887 RGB | 6x3 | 295.67 | 94 | about 3x finer than T1: cobbles are ~7 art px |
| T4 soil | 2172x724 RGB | 6x2 | 362 | 60 | furrow direction alternates by cell (measured, not assumed) |
| T5 water | 1774x887 RGB | 8x4 | 221.75 | 18 | chunky (12 px blocks) |
| T6 banks | 1774x887 **RGBA** | 10x5 | 177.4 | n/a (sprites) | genuine PNG alpha, not a JPEG conversion; soft matte with red/pink fringe |

Findings: none match an integer 5x grid; **the logical pixel density is not consistent between sheets** (30, 48, 94, 60, 18 art px per 32 px tile-equivalent);
only 7 of 60 tiles were seamless as supplied. Decision: keep the 32 px logical tile standard for layout and collision, but every texture keeps its native art
period at **one art pixel = one logical pixel** (period 30/48/94/60/18). Squeezing all to 32 would have destroyed the stone and over-magnified the water.
Originals are preserved read-only in `art/source/sheet07..12`, with provenance in `art/manifests/sources.json` (class generated, unverified).

## 2. Pipeline additions (`tools/assets/terrain.mjs`, `terrain_pack.mjs`, `terrain_sheets.mjs`, `lib.mjs`)

Per-cell grid fitting by within-block variance, block-median extraction (nearest-neighbour normalisation, no blending), magenta keying for decals, selective
grading (hue/saturation/value per sheet: T1 hue +7, T2 muted, T3 de-pinked, T4 slightly cooled), seam repair, tone matching within a family (gain only), T6
alpha cut (alpha >= 150, colour averaged only from confident pixels so the matte fringe never leaks), sprite reduction to gameplay scale (0.25), and a
**truecolor** atlas (`src/art/millbrook/terrain.png`, 495 KB, 142 frames, no palette). Seam repair: a first attempt (wide-band min-error cut) was **rejected**:
it repeats half the tile at half the period and showed as banding in the repeat sheets. The shipped method is a gradient-domain ramp over 5 px (moves and
duplicates nothing) plus, only if still poor, a narrow 12% min-error cut, chosen by a 3-pixel-gap seam metric. One tile (t3_1_2, mossy flagstone) is
rejected as unfixable. Mean worst-axis seam quality 1.23 (>= 1 is no worse than any interior step; measured with pixel pairs three apart straddling the wrap, because a ramp makes the 1-px step exactly zero and the earlier ratio meaningless).

Retained from earlier phases: all architecture, vegetation, objects, hero, shadows, wheel/splash, the cobble-diamond tile override, flowers/ferns/mushrooms.
Replaced: the old grass/dirt/cobble/water/soil base textures (Phase 1 atlas frames remain in the env atlas but are no longer sampled by the ground baker).
Rejected: wheel-scratch decal `pd_3` (diagonal, unusable for east-west roads; ruts are generated instead), T5 overlay row 1/2 sprites are used only as reflections/ripples.

## 3. Integration

* **Grass**: zone-chosen plain variants (low-frequency noise, ordered-dither borders so zones are never straight seams), meadow zones, shade variant only under tree canopies (shade spots from the art map), tone-matched at pack time. T1 decals replace the old tuft sprite as independent vegetation decals.
* **Dirt**: variants by zone, worn/trampled middle only inside wider road bodies, sparse pebbles/worn-patch decals, **wheel ruts only on straight runs and only along the road's own direction** (none at junctions/plazas). Phase 2 winding layout kept.
* **Stone**: three families, per-tile variant: weathered cobblestone (public plaza), flagstone (inn forecourt), decorative paving **registered but unused** (reserved for academies/wealthier places). Each tested individually.
* **Soil**: per-tile variant; the garden uses east-west furrows (the way crops are planted), continuous across tiles (tested).
* **Water**: separated layers. Static baked bed (deep texture by zone, ordered-dither shallow gradient over ~11 px, sediment tint from the bank earth, foam intermittent). Moving surface: two world-aligned crest/trough patterns drifting at different slow speeds (1 and 0.6 px per 260 ms step) clipped to a per-chunk water mask, re-rendered only for visible chunks. Independent reflections (T5 sprites) fade on their own staggered cycles; ripples at bridge supports and the mill footing. The four deep/four shallow textures are **not** frames of an animation. Reduced motion shows the still first state. The old 4-phase repainted chunks are gone.
* **Riverbank**: the water mask is a half-resolution blurred signed-distance field plus low-frequency noise, so a one-tile step becomes a bend and no square protrusion remains; a wider exposed wet-earth band dries into turf; shoreline dressing (`shore.ts`) is rule-based from the baked maps: reeds/cattails at the waterline, lily pads and river rocks in shallows, earth/gravel/roots/pebbles on walkable banks, tall things (reeds, rocks, cattails) only in water or on blocked tiles - except small reed and grass tufts, which may stand on walkable bank - flat dressing never crossing a chunk-grid line, nothing on reserved bridge/mill tiles; deterministic and region-independent (tested).
* **River geometry/collision** (`millbrook_mill.content.ts`): the river now meanders east in the south (rows 16-22) and shifts in the north (rows 1-2); two boulders and one tree moved with it; a walkable bank strip lies between the garden fence and the water. Bridge (x22-24, y11-12), mill contact, routes, entrances and facilities are unchanged; reachability test passes. The bridge deck is now a `deck` layer drawn over the water surface and under actors.

## 4. Performance versus Phase 2 (headless Chromium, iPhone 13 profile; same script as Phase 2)

| | Phase 2 | Phase 3 |
|---|---|---|
| sustained fps while walking (1x/4x/6x) | 60 | 60 / 59.9 / 59.5-59.8 |
| art mode appears (native/4x/6x) | 0.19/0.63/0.97 s | 0.23-0.26/0.85-0.87/1.10-1.14 s |
| all visible terrain painted | 0.40/0.89/1.20 s | 0.62/1.34-1.46/1.62 s |
| longest main-thread block | 52/227/357 ms | 87-109/321-337/439-458 ms |
| first-frame worst draw | 60-80 ms | 85-109 ms |
| terrain/atlas download | env 146 KB | + terrain 495 KB |
| memory estimate | ~10 MB | ~9 MB (one picture per chunk; mask + surface only for water chunks) |

Final figures after the audit fixes (2-tile margin): art mode appears 0.25-0.27 / 0.83-0.85 / 1.24-1.32 s (native/4x/6x); all visible terrain painted 0.70-0.74 / 1.30-1.37 / 1.80 s; longest block 99-115 / 334-391 / 510-598 ms. Versus Phase 2 that is roughly +40-70% on start-up and the longest block; steady-state stays 60 fps (smoke 206/206).

**Honest assessment: start-up got slower (roughly +30-50%)**; steady-state frame rate did not change. Causes: a larger truecolor atlas to decode and read back, more noise fields and a blurred distance field per chunk, and shoreline placement. The synchronous first chunk is the longest block. Not addressed here (no concrete failure; steady-state is fine); candidate fixes are in TECH_BACKLOG (bake the first chunk in the worker behind a flat placeholder, cache baked chunks, lower-resolution noise). Backlog items 37-41 were not touched.

## 5. Tests and audit

976 vitest tests passed (67 files) at the implementation commit; the audit-fix commit added one chunk-identity test, so the current count is 977 (reconciled in VISUAL_REFINEMENT_ASSESSMENT.md part 2, D); smoke 206/206; typecheck clean. New/replaced tests: ground baking (stone families, furrow direction and continuity, ruts, riverbank curvature, graded stationary depth, land-distance map), shoreline dressing (determinism, region independence, placement rules, reserved tiles), terrain atlas (truecolor, family completeness, binary alpha and fringe, seams, tone matching, rejected tiles, overlap), art maps (terrain atlas frames, variants, reservations). **Replaced** (design removed the behaviour): the "path is a muted tan" test (grading now happens in the pipeline) and the "flow phases change open water only" test (phases removed). Independent audit: see section 7.

## 6. Deliverables

`art/screens/phase3/` (identical-camera shots, portrait 390x664 and landscape 664x390, `before_after_*.png` with Phase 2 on the left, `river_animation_portrait.webm`); `art/contact/terrain_repeat_*.png` (original-as-supplied vs processed repeats per material, `terrain_repeat_all.png`), `terrain_atlas.png`, `terrain_t6_sprites.png`; manifests `terrain_findings.json`, `terrain_report.json`, `terrain_atlas.json`.

## 7. Audit (independent, Opus `code-auditor`) and fixes

Verdict: ship after fixes. Fixed: (1) **chunks were no longer pixel-identical to the whole map** (the blurred water mask and later distance passes outreach a 1-tile window margin): margin is now 2 tiles, and a new test bakes a meandering river with shade spots and variants at unaligned offsets (about 44% more work per chunk; start-up numbers above were measured before this change and are superseded by the final figures below); (2) a source-sheet file-mode assertion that fails on a fresh clone was removed (the hash check proves the files are unchanged); (3) flat shoreline sprites and glints that would be cut at a chunk border are no longer placed; (4) tall dressing is collected from a one-chunk ring so reeds do not pop in at the screen edge; (5) the grass notch at (25,14) was filled with water so a walkable tile is no longer a third submerged; (6) manifest figures corrected (best-fit search recorded separately from the density used; seam metric; 7 of 60 seamless as supplied); (7) tautological tests replaced; (9) a latent crash in the packer guarded. Not changed: the bridge deck no longer receives static shadows (none fall on it in this layout), and some rounded corners still draw up to ~160 px of land on solid water tiles (small invisible-wall effect at 2 corners, e.g. (23,22), (22,2)); collision is deliberately not derived from the art. Reachability, bridge, mill and facility checks passed.

## 8. Remaining deficiencies

* Grass reads fairly uniform bright green; meadow/shade variation is subtle at phone scale.
* The river is only gently meandering in the mill section (the mill and bridge fix its course); banks are good but not yet "natural" in the rows 5-12 stretch.
* Stone texture hue is a neutral olive-grey after de-pinking; the plaza edge uses the older procedural moss tint.
* The generator's inconsistent density (stone ~3x finer than grass) is visible if a stone and a grass region are compared closely; a re-generation at one density would be better than any processing.
* One of 60 supplied tiles was rejected as unfixable (`terrain_atlas.json`), and a few others carry a faint remaining seam visible only on close inspection of the repeat sheets.
* Start-up cost (section 4).

## 9. Recommendation

The environment is a good **visual benchmark candidate for ground, water and shoreline** and a clear improvement on Phase 2, but I recommend the owner's phone review decides, with two reservations: start-up time should be tightened before the pipeline is reused on larger maps, and the texture density inconsistency should be fixed at the source for future collections.
