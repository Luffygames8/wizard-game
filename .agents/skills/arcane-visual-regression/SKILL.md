---
name: arcane-visual-regression
description: Use when verifying that a rendering, art, camera or interface change did not alter the game visibly or in performance: identical-camera screenshots, terrain hashes, pixel diffs, camera and orientation matrices, touch verification, start-up and large-map performance, before/after sheets for the owner.
---

# Visual regression testing

## Existing infrastructure (use it, do not rebuild)
| Need | Command |
|---|---|
| Identical-camera screenshots, six positions, portrait and landscape | `node scripts/art-shots.mjs <outdir> [--reduced] [--camera legacy] [--vps name=WxH:SWxSH@dpr,...] [--only a,b] [--overlay]` |
| Terrain hashes per chunk (ground + shoreline dressing) | `npx vite-node scripts/terrain-hashes.ts --check art/manifests/baseline_terrain_hashes.json` |
| Camera and orientation matrix | `node scripts/camera-matrix.mjs <out.json> [--camera legacy] [--landmin N]` |
| Real touch checks | `node scripts/touch-verify.mjs <out.json>` |
| Mobile smoke (about 220 checks, fps under CPU throttling) | `node scripts/spatial-smoke.mjs` |
| Start-up performance, same machine comparisons | `node scripts/perf-startup.mjs <out.json> --runs 5` |
| 150 x 150 map stress and retention | `node scripts/stress-largemap.mjs <out.json>` |
| Asset checks and before/after | `node tools/assets/check.mjs compare <a.png> <b.png> <out.png>` |
Baselines live in `art/baseline_4a0` (reduced-motion screenshots), `art/manifests/baseline_*.json`.

## Rules
- Pixel diffs need **reduced motion** (`--reduced`): the river animates otherwise. Two reduced runs of unchanged code are byte-identical; if they are not, fix the harness before trusting a diff.
- Compare like with like: same viewport, same position, same camera policy. A baseline records the camera configuration it was taken under.
- Performance numbers vary about +-25% run to run on the shared machine: report medians of 5, rebuild the previous commit in a worktree and measure both in the same session, and never call a target met from one sample. Primary start-up measure is `viewReadyMs`; the six-chunk time is historical.
- Never weaken or relax a baseline to make a diff pass; if a change is intended, say so, re-capture and commit the new baseline separately with a reason.
- Screenshots in git are large: commit comparison sheets and the few frames that prove a point, prune the rest.
- Report what headless Chromium showed separately from what needs a physical phone.
