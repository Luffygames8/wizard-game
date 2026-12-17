# Visual Refinement Phase 2: layout, shadows, proportions, controls

Branch `claude/spatial-prototype`; stable untouched. Existing artwork only; replacement terrain art is specified in `docs/TERRAIN_ART_SPEC.md` and the waterwheel in `docs/WHEEL_ART_SPEC.md`. Map stays 32x24.

## Layout and collision (authorised)
24 tiles became blocked, none became walkable; every walkable tile is still one connected area (flood fill, tested). Blocked now: lamp posts (4,9) (8,9) (9,13) (15,13); planters (14,16) (16,16); mill working area: water barrel (17,10), grain sack (21,10); woodshed (16,3); cart (15,9); rocks on the banks (21,3) (25,4) (25,8) (25,16) (25,20); river widened and made irregular on nine tiles. Visual-only: winding road (wide in the west, narrowing at a bend through rows 10-11, wide again to the bridge), organic cobbled plaza, trodden mill trail, herb beds in front of the cottage, connected garden fence with gate posts either side of the gate gap. No waterfall: the river runs on level ground, so none is justified. Entrances verified: inn door, stall, bench, sign, garden gate, both bridge ends; the alley between cottage and mill is one tile wide at the cart (it already was further in).
## Shadows
Default strength 0.36 to 0.24; buildings cast only from their foundation (a thin strip along the base and a short step right, no contact ellipse, no roof block); trees cast a compact canopy blob; props a small ellipse plus short projection; every shadow has a half-tone checker rim and a flat interior (pixel-art edge).
## Proportions
Crops 0.46 to 0.26 scale (about 20x22 px) planted two per tile as rows on furrowed soil; scarecrow, fence, doors, stall and furniture reviewed against the hero. The character-scale comparison was sent in chat (`art/contact/character_scale.png`); the player was not changed.
## Controls
Green and gold kept; borders 3 px to 2 px at reduced opacity, outer dark ring and drop shadows removed, Start 64 to 54 px minimum width and 13 px type (44 px height kept for touch). Opacity, size, handedness, visibility, orientation unchanged.
## Tests replaced or changed (CLAUDE.md)
`shadow.test.ts`: the tall-sprite direction case now uses a tree (buildings no longer cast the whole silhouette), thresholds lowered; added foundation-following, half-tone rim and south-light cases. `artmaps.test.ts`: the tautological groundOver line replaced by a real check; crop height cap 40 to 24; added layout tests (one connected walkable area, entrances and gate reachable, road continuity, furnishing keys sit on blocked tiles, rocks touch water); flower cover may sit on herb beds. `ground.test.ts` corner and chunk tests (Phase 1 audit). Audit fixes: median resize bug in `tools/assets/lib.mjs`, wheel spec contradictions, shadow ellipse clipping.
## Rendering scalability (recorded, not changed): `docs/TECH_BACKLOG.md` items 37-41.
