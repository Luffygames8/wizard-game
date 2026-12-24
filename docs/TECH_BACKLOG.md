# Technical and design backlog (decisions recorded, work not started)

Items the owner has decided or flagged, collected so they are not lost. Nothing here is authorised unless stated. Detail lives in the linked documents.

## Equipment (owner, after Step 5)
1. **Equipment changes cost no game time.** Equipping, unequipping and comparing are ordinary character management. Today `smith_equip` / `smith_unequip` default to 15 minutes (`slots: 0` falls back to `QUICK_ACTION_MINUTES`); the Character screen states it honestly. Remove during the calendar and action-duration redesign (set `minutes: 0`), together with the line "Changing equipment takes 15 min" in the preview.
2. **No blanket age restriction.** A child cannot change equipment today because childhood mode refuses most actions ("Children cannot do that yet", `systems/childhood`). Eligibility should come from item requirements and character capabilities, not age. Revisit with the age-10 start and the childhood mode.
3. **The second accessory slot must be directly addressable.** Selecting a slot must equip into, or replace the piece in, that slot. Needs `smith_equip` to take a target `slot` parameter (and `slotFor` to honour it), then the temporary "it would go in your other slot" note and the replace-the-first behaviour disappear. Update the tests (`preview.test.ts` already pins the current behaviour).
4. **Equipment accomplishments.** Distinguish acquiring, creating, discovering, mastering and equipping. Forging legendary equipment is a smithing accomplishment; discovering a legendary artifact is an exploration or historical accomplishment; merely equipping something is not generally a major accomplishment or a victory. Today equipping can earn feats and titles (`standing:grant`, feats triggered by `weaponGrade`) and `smithing:legendary_blade` can secure the legendary-forging victory when the hero's own legendary blade is equipped. Fold into the lifetime accomplishment redesign (`docs/DIRECTION_PLAN.md` section 16) and the planned Chronicle; preserve historical accomplishments and save compatibility.
5. Export one `gearModSources(s)` from smithing used by both the modifier provider and the preview, so abilities, passives and set bonuses cannot diverge (architect recommendation).

## Progression
6. **Character level and XP stay off the interface.** Character development is shown through attributes, discipline ranks, talent levels, ability proficiency, academic qualifications, professional achievements, reputation, and equipment and special abilities. Do not remove the underlying level system before evaluating its architectural dependencies (stat points per level, level-gated content, feats granting XP, `charxp` sources); that evaluation belongs to the future progression redesign.

## Events
7. **Declined events.** Never leave the player stuck (done: `declineEvent`). The eventual event system must distinguish optional encounters, mandatory narrative developments and events that need a meaningful fallback consequence; a player must not avoid every intended consequence merely because they cannot afford an option (example: `dg_hd_dead_magic`). Candidate: a forced lowest-cost outcome for mandatory events.
8. **Player/simulator discrepancy:** the UI decline marks the event seen; the simulator's `closeEvent` (`src/sim/sim.ts`) does not, so it can redraw the event immediately. Decide the intended behaviour and make them match. Also: declined events are recorded as discovered in the codex (`meta.ts`).
9. No broad narrative-system redesign now.

## Calendar and recovery (see `docs/CALENDAR_EVALUATION.md`, `docs/SLEEP_AND_RECOVERY.md`)
10. Ordinary merchant deals take no time; substantial commercial activity keeps durations.
11. Daytime sleeping and naps; a recovery model; floor quality (now 0.5) is a balancing parameter.
12. Phases B to D of the calendar are a separate authorisation.

## Rendering and art (see `docs/ART_DIRECTION.md`, `docs/ART_STANDARDS.md`)
13. Large-map rendering and chunk caching: only when a map needs it.
14. Asset pipeline (manifest, atlas packer, autotile, scenery mark type, 9-slice UI): after the owner's asset sheets and an explicit authorisation of the integration test. The image-processing library (Sharp or equivalent) is approved as a development-time dependency only. Palette: shared core plus extensions, no rigid colour cap (`docs/ART_DIRECTION.md` sections 6-8). First a small representative integration test (grass, path transitions, cobblestone, river and banks, a tree, a timber-framed building, a character sprite, an icon, a UI frame), then the library.
15. Millbrook reconstruction from the concept: after assets, as its own authorised step.

## Storage safety: low limitations (recorded at the owner's acceptance of `78f6646`, for future review)
- The "Save and leave" confirmation adds no warning of its own when the browser cannot save (the "Not saved" marker is the warning).
- A stored value whose read failed stays unsaved until the page is reloaded (deliberate: it is never written over unread).
- DevShell (development only) reports nothing when a write is refused.
- Failures were injected in Chromium only: no real private-browsing or full-storage phone.

## First season (recorded at S1, not started)
- **Relationships over years.** The +25 routine limit is per season, so routine activities alone reach the 100 maximum in about a year. Before later seasons pay, decide a
  lifetime ceiling for routine activity (for example, "close friend" at 60 needs an authored shared event).
- **Lesson wording for poorer households.** Lessons in the schoolroom are still named by household schooling ("whatever your family can teach", "the temple charity school").
  Decide whether the schoolroom lesson is the same school for every opening child.

## Interface
16. (DONE, see `docs/ACTIVITY_LOG.md`) Step 6, the categorised Activity Log (`s.sys.activity`, `notable()`, architect then auditor), starts once the owner has passed Step 5 on a phone. It records battles, purchases and sales, items acquired or used, training results, attribute and proficiency gains, new abilities, educational accomplishments, crafting and research results, discoveries, quest developments, significant relationships and narrative events; never walking, menu navigation, generic time passage or internal calculations; consolidates related outcomes; limits notifications; stays separate from the future Chronicle.
17. Development test kit: gated to development builds, the prototype artifact or `?kit=1`; must never ship in a release build.
18. Real art replacing the placeholder icons, sprites, portraits and UI frames.

## Activity Log follow-ups (after Step 6)
19. Per-system wording: custom describers or `notable()` calls for smithing commissions, research, contracts, academy courses and guild promotions; more probes (companion bonds, business milestones).
20. Decide whether discipline progress is shown as numbers ("+34 progress") given that level and XP stay off-screen.
21. Consider keeping a few older importance-2 entries beyond the 300 cap (250 recent plus 100 older milestones) if long lives lose interesting history; the Chronicle is the permanent home.
22. Optional: lower per-action probe cost (cache relation tiers per frame) if the simulator overhead matters.

## Owner decisions after Step 6
23. Chronicle: permanent storage outside any retention cap; the legacy system separates accomplishments of previous characters from those personally earned by the current one. Part of the accomplishment and legacy redesign; not started.
24. Monitor simulator time as systems grow (persistent NPC simulation, worldwide examination rankings, academic institutions, independent organisations). Baseline: Activity Log recording costs about 13 percent of simulator time; keep the "identical final state with recording off" test green.
25. Activity Log coverage and wording gaps (per-system describers, probes, event wording) are accepted for now: address them as each system is redesigned (items 19-22).
26. Step 7 was approved and built: see `docs/UI_DIRECTION.md` section 20 and the follow-ups below.

## Step 7 follow-ups
27. **World Map (geography).** The schematic is a diagram because the world data has no coordinates. A real map needs authored positions (or a designed world layout) per location; decide with the art direction and the world-reconstruction project. Fast travel from the map is a separate decision.
28. **Local maps beyond Millbrook.** The Local map draws any place that has a tile map; every other place has none yet.
29. **Pursuit categories to add** (via `registerPursuitCategory`): academic coursework detail, research, professional careers, exploration goals, personal goals, investigations. Each needs its own engine state first; none is faked.
30. **Dialogue portraits.** The portrait slot is a placeholder. Real portraits for important recurring characters wait for the art authorisation.
31. **Autosave and manual slots.** Playing a loaded manual slot keeps it up to date (it is the autosave target for that life). If players want a pristine checkpoint they save to another slot; revisit with real player feedback (an alternative is a per-slot "locked checkpoint").
32. **Settings not offered because the feature does not exist:** audio, vibration, colour-blind palettes, reduced motion. Add each with its feature.
33. **Title, End and Legacy** keep their older look; a visual pass belongs to a later step.

## Owner decisions after Step 7 (accepted subject to phone review)
34. **Map knowledge model (not yet implemented).** Eventually distinguish locations the character *knows about*, has *personally visited*, routes *explored*, and *undiscovered or hidden* ones, so the map reflects the character's real knowledge and exploration history. Needs visited/explored tracking in saved state (a future, versioned or additive-private-state change). Today's schematic draws a road between any two discovered places, which can show a road never seen; this is accepted temporarily.
35. **Next milestone: representative artwork integration test**, awaiting the owner's initial asset collection and explicit authorisation. References supplied so far: master visual reference, revised Millbrook concept, terrain tileset, modular architecture sheet, trees and vegetation sheet (environmental objects, character sprites and UI/inventory art to follow at full resolution). Objectives: native-resolution terrain, seamless transitions, multi-tile buildings, character sprites and walk animation, object placement, foreground/background layering, character-to-building proportions, independent collision footprints, pixel-perfect scaling, camera behaviour, portrait/landscape, mobile performance, representative UI/inventory art. No quality loss for automation's sake; assets that cannot convert are classed as needing processing, manual correction, redrawing or regeneration. Not started: no Sharp, no atlas pipeline, no Millbrook reconstruction.
36. `claude/spatial-prototype` remains the active branch; nothing is merged into the stable branch until the owner has reviewed the artwork integration and the wider spatial experience.

## Rendering scalability (owner-recorded after Visual Refinement Phase 1; must be addressed BEFORE significantly larger maps are built)
37. **Whole-map shadow layer.** `ArtScene.buildShadows` allocates one buffer and canvas the size of the whole map (3 MB for 32x24; about 92 MB and over canvas-area limits at 150x150 tiles). Move shadows into the per-chunk bake with a margin of the maximum shadow reach.
38. **Chunk retention.** Baked chunk canvases (x4 flow phases for water) are never evicted. Add an LRU or distance-based eviction and release distant chunks.
39. **Lighting-related terrain rebakes.** Decals and shadows are composited into terrain chunks, so `setLighting` clears and rebakes terrain. A time-of-day or weather system needs shadows (and local lights) as a separate composited layer, not baked into the terrain.
40. **Initial rendering delay.** Terrain bakes in a worker; the first picture shows flat grass in chunks still on their way (except the one under the hero). Consider shipping pre-baked chunks for authored maps, a lower-cost first pass, or prioritising the worker queue for visible chunks.
41. **Per-map authoring.** Props and overrides are authored per map; a placement tool or rules per settlement type will be needed beyond the mill quarter.

## Phase 3 follow-ups and master-direction prerequisites (reconciled after the master environmental reference)
42. **Start-up cost of art mode** (extends 40): about +40-70% versus Phase 2 (art mode 0.25/0.85/1.3 s at native/4x/6x; longest block 99-115/334-391/510-598 ms). Options: bake the first chunk in the worker behind a flat placeholder; cache baked chunks; lower-resolution noise fields; skip the 2-tile margin for chunks without water. Reproduce and profile first.
43. **Shoreline art/collision discrepancy:** water drawn on a few walkable tiles and land on a few solid water tiles at rounded corners (examples (23,22), (22,2)). Collision stays authoritative. Constrain mask displacement, or give rivers a one-tile bank margin in the map.
44. **Residual terrain seams:** a few tiles keep a faint seam (ramp + narrow cut); one tile rejected. Regeneration with a seamlessness spec is the real fix.
45. **Inconsistent source texture density** (30/48/94/60/18 art px per tile-equivalent). Needs a single-density generation spec.
46. **Bridge deck is a separate layer** and receives no static shadows (none currently fall on it). Revisit if lighting becomes dynamic (with 39).
47. **Shoreline flat sprites and glints** are not placed where their box would cross a chunk-grid line (every 8 tiles), a deliberate trade-off; a post-chunk pass would remove it.
48. **Item 38 update:** chunks no longer hold four water phases; water chunks hold a mask and a surface canvas instead. Eviction is still needed for large maps.
49. **Master direction prerequisites:** asset integrity gate (ART_STANDARDS section 7), terrain shape primitive for ring roads and circular plazas, camera configuration matrix; see `docs/VISUAL_REFINEMENT_ASSESSMENT.md` part 2.

## Owner decisions after the master environmental assessment
50. **Small-screen scaling discontinuity** (320x568 @2: k=1, 20 tiles across, 18 css px hero; 352 css and up at dpr 2: k=2, 11 tiles, 36 px). Investigate in Stage 4A with the camera test matrix (portrait and landscape, available viewport, dpr, safe areas, control obstruction, readability). Optional future camera zoom is preserved as a possibility only.
51. **Character visible size**: the 32x48 cell holds a 36 px figure (verified); 36, 41 (preferred, not approved) and 47 are comparison candidates; no resize until approved; NPCs follow the same proportions with intentional variation.
52. **Circular terrain primitive** (Stage 4C): independently configurable fountain, flowerbed, plaza and ring-road dimensions; constant road width; continuous walkability; reusable by other maps; no unrelated features.
53. **Stages 4A (rendering foundation, with a 4A-0 baseline), 4B (asset integrity and visual regression), 4C (circular plaza and road)** are planned, each separately authorised; see `docs/VISUAL_REFINEMENT_ASSESSMENT.md` part 3.

## Stage 4A findings and owner direction (after the Phase 3 phone review)
54. **Landscape camera.** The 11-tile rule counts the short side, which in landscape is the HEIGHT left after browser bars (about 300-340 css px on phones), so k drops one step (3 to 2 at dpr 3): the world is drawn about one third smaller, the hero 24 css px instead of 36, 14-16 tiles tall. Measured by `scripts/camera-matrix.mjs`; comparison shots in `art/stage4a_camera_shots/`. Candidate: a separate, lower short-side rule for landscape (9) with portrait unchanged. Needs the owner's approval of the comparison before any change.
55. **D-pad dead cells.** `.dpad` is a 172 x 172 css px container with pointer events on; 57.6% of it (the four corner cells and gaps) swallows taps that would otherwise reach the world, and in landscape it covers world tiles the player may want to tap. Fix is CSS only (container ignores pointer events, buttons take them); not implemented (touch behaviour needs separate authorisation).
56. **Touch interaction direction** recorded in `docs/UI_DIRECTION.md` section 21: target regions from visible artwork, feedback for unavailable destinations, cancellation rules. Not implemented.
57. **Non-art entry cost.** About 60% of the longest main-thread block when entering the world is the engine and the text UI (`Play` computes `actionMenu` on every render; `newRun`), not the art: the placeholder world shows the same 290-550 ms blocks at 6x CPU. Candidate: memoise `actionMenu` per state or skip it while the world is showing. Touches shared UI, so it needs authorisation.
58. **Bake throughput.** Two workers halve the time to the first view but a chunk still takes 50-110 ms native; the distance passes (chamfer) dominate. Candidates: Int16 chamfer, lower-resolution fields where the pixels do not change, moving shadow masks and the atlas read into the worker.
59. **Shadow item scan.** Each chunk scans every shadow-casting prop (cheap reject first). Fine at mill-quarter size; a spatial index is needed at thousands of props.
60. **Per-orientation camera configuration** and **optional camera zoom settings** are preserved as possibilities only.
