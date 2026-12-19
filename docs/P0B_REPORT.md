# P0B report: reconciliation, performance experiment and P1 opening foundation

Branch `claude/spatial-prototype`; stable untouched; nothing merged. Sections are appended as each owner-authorised part is finished.

## 1. Plaza (approved: analytic circular plaza)
`mapkit.analyticPlaza()` builds a plaza from options (map size, disk radius >= 2, ring width >= 1, spoke width, fountain footprint). Shipped maps are unchanged. Corrections made: the spoke roads now run into the ring (the baker paints the disk over them) so the road joins are continuous (the notch is gone: a cross-section test measures the road width at every join); the temporary stand-in terrain (`coarseRegion`) now respects the analytic shapes; the fountain footprint and sprite are centred exactly on the plaza (tested for even and odd map sizes); collision stays the tile grid (only the fountain footprint is solid; tests). Verified: sizes from radius 3 to 10 and ring widths 1 to 4 validate (spawn open, one connected ring, everything reachable); baked ring is one connected piece joined to all four spokes; chunk bakes equal the whole map; the 12 baseline terrain hashes of the shipped map are identical. Residual: a faint road-texture line is still visible inside the disk edge where a spoke tile sits under the disk; cosmetic.

## 2. Performance experiment (measured, three independent changes)
Method: `scripts/perf-startup.mjs --runs 5` (medians), headless Chromium, iPhone 13 profile, portrait 390x664 and landscape 664x390, CPU throttle 1x/4x/6x, one build, variants selected at run time (`--cores N` emulates `hardwareConcurrency`; `?workers=N`, `?prewarm=1`). Files: `art/manifests/p0b_perf_*.json`. **This host has 4 real cores**: emulating 8 cores shows what a third worker costs here but cannot show a benefit that needs more physical cores.

First view painted `viewReadyMs` (the unchanged primary definition; coarse stand-ins are NOT counted) / longest main-thread block (ms) / JS heap (MB):

| | A baseline (2 workers, no pre-warm) | B pre-warm | C third worker (8 emulated cores) | D both |
|---|---|---|---|---|
| 1x portrait | 410 / 0 / 36.9 | 400 / 0 / 36.9 | 477 / 0 / 37.8 | 429 / 0 / 36.6 |
| 1x landscape | 603 / 0 / 40.0 | 604 / 0 / 40.0 | **720** / 0 / 40.8 | 674 / 0 / 41.2 |
| 4x portrait | 802 / 186 / 37.0 | 787 / 187 / 35.5 | 841 / 189 / 36.3 | 830 / 189 / 35.7 |
| 4x landscape | 1001 / 187 / 38.5 | 954 / 181 / 38.9 | **1133** / 196 / 41.1 | 1129 / 198 / 39.1 |
| 6x portrait | 1032 / 278 / 36.0 | 1098 / 300 / 36.0 | 1094 / 281 / 35.6 | 1219 / 312 / 35.4 |
| 6x landscape | 1269 / 277 / 39.0 | 1314 / 302 / 38.2 | 1423 / 302 / 39.5 | 1396 / 312 / 39.0 |

Findings. **Third worker: rejected.** On 4 real cores it makes landscape first view 15-20% slower (extra contention; heap +1-2.6 MB plus the worker's own memory, not visible to the JS heap). Its benefit would need more physical cores than this host has, so it cannot be demonstrated here; no phone was measured. **Pre-warming: rejected.** The differences (-5% to +6%) are inside the measurement's +-25% run-to-run spread, and at 6x it is slightly slower; its only expected gain was overlapping about 100 ms of worker start-up, which did not appear. **Profiling the start-up blocks:** a CPU profile at 4x (portrait/landscape start) shows the 245 ms long task is **not** one hot JavaScript function: unattributed native work ("program": decode, canvas, GC) is 347 ms; the largest JS self times are the first `draw` (72), atlas `pixels` (45), `toChunk` (39); `chunkShadow`, `maskFor` and the rest are 10-20 each. So the block is spread over first-frame work; removing it would mean splitting first-frame work across tasks, which I did **not** do (the 6x block is already about 280-295 ms, borderline against the 300 target, and the change would be a renderer start-up restructure beyond this authorisation).
Decision taken: the defaults stay exactly as before (2 workers from 4 cores, 1 below, no pre-warming); the experiment's hooks are kept dormant and off (`src/ui/world/art/prewarm.ts`: `?workers=3`, `?prewarm=1`) so a real phone can repeat the comparison. The existing definitions were not changed and no persistent terrain cache was added. After the change the default run reproduces the baseline within noise (`p0b_perf_E_default.json`: view ready 407 / 580 / 837 / 1048 / 1061 / 1314 ms).
Still open (unchanged): A2 landscape first-view misses, which are caused by landscape needing 9 chunks against 6.

## 3. Documentation reconciliation (applied; one docs commit)
Applied to CLAUDE.md (binding decisions and authorisations; AGENTS.md regenerated), STORY.md, DIRECTION_PLAN.md (decisions D25-D28, a list of Phase XIII proposals recorded as pending), GDD and SPEC (banners), and the three content briefs (one-line notes). Family relationships, marriage, biological children, adoption, apprentices, living predecessors and voluntary succession are recorded as retained long-term design and **not authorised for implementation**; D21's inherited-circumstances versus personal-reputation distinction is preserved verbatim in CLAUDE.md. Geography, talent probabilities, combat formulas, racial lifespan scaling and currency are listed as pending and not decided.
Test replacement (rule: replace, never silently delete): `src/tools/instructions.test.ts` required the exact phrase "No romance, marriage or children" in CLAUDE.md and AGENTS.md; the owner changed that rule, so the test now requires "the engine has no romance, marriage or children" (the unchanged present-day engine rule), which both files contain.
