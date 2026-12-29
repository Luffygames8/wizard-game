---
name: arcane-sprite-production
description: Use when producing, normalising or checking Arcane Life sprites and animation frames (characters, NPCs, props, buildings, the waterwheel splash, shoreline sprites): anchors, scale, cropping, transparency, frame registration, atlas packing, animation previews. Also when a new sprite sheet arrives and must become engine-ready.
---

# Sprite production and animation

## Standards (read, do not copy)
`tools/assets/standards.json` (hero: 32x48 cell, visible 36-37 x 18-19 px, feet row 46, anchor 16,46; sprites have binary alpha and no matte fringe), `docs/ART_STANDARDS.md`, `docs/WHEEL_ART_SPEC.md`, `docs/ART_INTEGRATION_TEST.md`. Scale is per asset in `art/manifests/assets.json`; **do not resize the character** (owner: 36-37 px visible is the baseline).

## Pipeline (existing)
`tools/assets/inspect.mjs` (record the original in `art/manifests/sources.json`), `build.mjs` (manifest to processed PNGs to `src/art/millbrook/{env,hero}.{png,json}`), `lib.mjs` (extraction primitives: `resizeArea` mask mode removes matte fringe). The manifest rect and scale of an asset are the record; fix the manifest, rebuild, never hand-edit an atlas.

## Procedure
1. Original sheets are read-only. Record provenance first (`inspect.mjs`), then extract.
2. Anchor convention: bottom-centre on the base row (`ax = w >> 1`); the hero's anchor is its own (16,46). Depth sorting uses the tile row of the anchor.
3. Animation frames share ONE scale and ONE anchor; the feet row and bounding box may not wander (`animation` tolerances in standards.json). Do not generate frames independently of a seed frame.
4. Check: `node tools/assets/check.mjs atlas hero|env|terrain` (anchors inside frames, registration of walk groups, alpha, fringe, cropping) and `node tools/assets/check.mjs alpha <png> binary`.
5. Preview: `node tools/assets/check.mjs preview-anim hero '^hero_s_' art/contact/hero_s.html 6` writes a strip with anchor and feet marks plus a self-contained HTML player (no network).
6. Accepted exceptions are listed with reasons in `tools/assets/known_issues.json`; add one only with a reason, never to silence a new defect.
7. The visual identity of a sprite is the owner's call (skill `arcane-art-direction`).

## Do not
Generate or commission artwork, upload sprites to any service, stretch sprites non-uniformly (`stretchReport` flags unequal block sizes), or change collision to match art (collision comes from the map; art is presentation).

## Sprite Forge (development tooling)
For walk and action animation also follow `tools/sprite-forge/README.md`: pinned upstream tools, the frame review (`tools/sprite-forge/review.py`), one-frame repair and the image handoff. The standards and limits above stay authoritative.
