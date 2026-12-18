# Arcane Life production checks

Scope of the first trial, based on a7be4f0. Accept when the T5 check reads original and packed pixels without overwriting them, exposes dropped overlays, distinguishes review items from structural failures and catches deliberately damaged fixtures. No gameplay or asset replacement.

## Common checks

Define a visible acceptance condition before edits. Work on a separate branch, record the base, and review the changed paths before integration. Use existing tools first. Run from the repository root with development dependencies installed.

    node tools/assets/audit-t5.mjs --preview
    node --test tools/assets/check-t5.mjs

The audit writes JSON to stdout. Structural errors exit nonzero. Review items need interpretation. The optional repeat preview goes to a new temporary directory printed on stderr. Open it at integer zoom. Each of the four columns contains a 3×3 repeat, deep above shallow. It excludes moving layers.

In a full checkout run npm run typecheck, npm test and npm run build. For browser work with Playwright and Chromium available, run node scripts/spatial-smoke.mjs --shots <temporary-directory>. Report test counts, failed steps, missing prerequisites and exact files changed. Avoid claiming phone verification from browser emulation.

## art-direction

Read docs/ART_DIRECTION.md and inspect the closest accepted in-game scene. Compare top-down camera, upper-left lighting, doorway and character scale, silhouettes and readability at phone size. Match the approved material palette within each region. Flag creative departures with a side-by-side crop for owner review. Preserve the original.

## terrain

Read docs/VISUAL_REFINEMENT_PHASE3.md. Compare source dimensions and checksum against art/manifests/sources.json. Follow the fitted cell size through tools/assets/terrain.mjs, terrain_report.json and terrain_pack.mjs to the runtime atlas. A map tile and a repeating texture can have different periods. Inspect both axes and animated layer boundaries. Keep deep and shallow variants separate from glints and ripples. Run the common T5 checks for water. Other sheets require their own layout specifications.

## sprites

Identify the approved still and direction order. Inspect art/contact/hero.png or mill_wheel.png alongside the runtime frame records. Align each frame by the foot or axle anchor, compare bounds and palette, then inspect a full loop including the last-to-first transition at game scale. Report the exact frame and pixel offset for unintended drift. Preview a candidate strip separately before repacking.

## motion

List trigger, input lock, first visible feedback, end state and cancellation behavior. Exercise rapid open/close, interrupted movement, orientation changes and reduced motion. Keep state changes independent of animation completion. Verify the still state conveys the same information. Use existing CSS and Canvas timing before considering additional libraries.

## visual-qa

Select matching art/baseline_4a0 scenes and check camera mode, viewport, scale, game time and player position before comparison. Capture portrait and landscape at the bridge, mill and spawn. Separate expected camera differences from clipping, broken touch targets and seams. Record conditions for frame times. Preserve the prior baseline until replacements are reviewed.

## assets

Treat art/source as immutable. Check provenance and hashes, then trace each asset through art/processed, art/manifests and src/art/millbrook. Regenerate only in an isolated working copy. Compare frame names, crop boundaries, anchors, transparency and colour counts. Keep missing or newly introduced frames visible in the review. Do not send artwork to a service without permission.

## Trial results

The source matches its manifest at 1774×887 RGB. The requested 1280×640 grid is a design reference. All eight packed 18×18 water textures pass opacity, bounds and anchor checks. Five glints and eight ripples survive. All eight reserved cells are blank. The vertical seam score of w_shallow_2 is 0.903. The score compares internal variation with wrap variation. Below one calls for visual review and does not establish a visible defect.

Replaying the existing fitCell and extract functions in isolation showed that wg_2, wg_3 and wg_4 passed the initial sample cutoff (76, 72 and 76 live samples against 12). Each fitted to 17×17 and yielded zero opaque pixels after block keying. The packer has no frame to include. Before changing thresholds, compare a glint-only extraction against the original at phone scale. Watch for magenta fringing. No runtime change is proposed without review.

The read-only audit passed with four review items. Nine Node tests passed using Sharp 0.35.6. The repeat preview was inspected. A full checkout was unavailable here, so application typecheck, Vitest, build, browser smoke and client skill discovery remain unverified.

## External tools

This trial uses original project instructions and the existing Sharp helpers. OpenAI Game Studio informed the anchor and loop review. LottieFiles motion-design-skill informed the timing checklist. No external skill code was copied or installed. GSAP can support 2D work, but this trial needs no new animation dependency. Scenario generation requires separate account and cost review. No paid service, model training, engine migration or plugin installation is part of this change.
