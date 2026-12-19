# P0A technical preparation: report

Branch `claude/spatial-prototype`; stable untouched; nothing merged. Scope (owner message): save safety, P1 specification, a performance assessment, an isolated plaza experiment, proposed document amendments. **No gameplay, no P1/P2, no combat, no new artwork, no world reconstruction, no schema change, no v13.**

Acceptance criteria written before the work (working rule 1): (1) 18 real v12 lives exist as committed fixtures with deterministic load, round-trip and play-on tests, and every existing fixture still passes; (2) a P1 specification exists that the owner can read and decide on, with exact regression scenarios; (3) every outstanding performance target is explained with causes, options, risks and benefits and nothing in the renderer was redesigned; (4) both plaza variants render with a fountain, a complete cobblestone disk and a continuous dirt ring at the real gameplay camera in portrait and landscape, the shipped map and its collision untouched, and shipped maps bake byte-identically; (5) document amendments are proposals only; (6) typecheck, full tests, build and the browser suites pass; work is committed in separate commits and pushed.

## 1. Save safety (`scripts/capture-v12-fixtures.ts`, `src/core/__tests__/saves/v12_*.json`, `fixtures_v12.test.ts`)
18 fixtures, all real lives captured from the code at `SAVE_VERSION` 12 (no JSON edited by hand; the two spatial lives are set up by script: location, discovered place, a clock advance and a few steps): a newborn; children at 7, **exactly 10** and 12; a fresh adult of 16 (the current Explore Millbrook start); an early adult (17); established lives (an academy term, a guild swordsman of 30, a dungeon delve); progressed lives (a blacksmith of 60, a regional chain, a legendary chain, a victory prompt); two spatial lives (Millbrook and the mill-quarter art map); a successor life; two ended lives. About 1.4 MB. Captures are reproducible: re-capturing four of them differed only in the random `runId`.
Tests (62): coverage, every file is version 12; each loads with identity, ages, money, clock, status, location and seed intact; save-then-load equals the file and a second pass is byte-identical; the RNG state survives a reload; the same scripted actions from two loads give identical lives and a mid-way save/load changes nothing; spatial position survives and reconciles without moving; birth talents and `talentKnown` are preserved; a **schema guard** snapshot of the top-level fields so a new field cannot arrive by accident. Existing v2 and v11 fixtures still pass (full suite below).
**Audit fix:** the independent audit found that the first capture of the "regional chain" fixture matched any chain (the rule tested a field that does not exist) and had stored a legendary chain; the rule is fixed and the fixture re-captured (it now holds `chain_sylvara_dimming_stars`). A successor fixture is a 75-year-old dwarf heir (real v12 behaviour, not a typical successor).
**Not captured:** a graduate (no bot life graduated within 10 seeds x 6,000 steps, so no fixture; the v11 set has one that migrates), and no profile (meta) fixture (a separate store, untouched). Limit: the academy fixture is a life aged 64 because the bots enrol late.

## 2. P1 specification
`docs/P1_OPENING_SPEC.md`: definitions (three independent ages; a birth-year cohort), 12 groups of acceptance criteria (A-L) covering every item in the owner's list, and 12 regression fixture scenarios (T1-T12) with fixed seeds. Verified facts it rests on: the clock placement for the final evening needs no schema change (checked: winter day 90 18:00, then 00:00 spring day 1 with `ageSeasons` 40 to 41); `newRun({startAge:10})` already works but starts 359 days before the year end, gives a parent aged 18-40 whatever the child's age, and puts the life in season-long childhood steps. Open decisions it cannot make are listed in its section 5.

## 3. Foundation performance assessment (no renderer change made)
Fresh sample (`scripts/perf-startup.mjs`, 3-run medians, headless Chromium, iPhone 13 profile, today's code incl. the landscape rule 8):

| | art mode appears (target) | first view painted `viewReadyMs` (target) | longest main-thread block (target) |
|---|---|---|---|
| 1x portrait | 157 (200) met | 418 (450) **met** | 0 |
| 1x landscape | 153 (200) met | **617 (450) missed** | 0 |
| 4x portrait | 510 (650) met | 823 (950) **met** | 200 (n/a) |
| 4x landscape | 529 (650) met | **1081 (950) missed** | 196 |
| 6x portrait | 781 (1000) met | 1131 (1300) **met** | 292 (300) **met, barely** |
| 6x landscape | 748 (1000) met | **1318 (1300) missed by 18 ms** | 289 (300) met |

Compared with the last documented samples (DIRECTION_PLAN Current state): portrait now meets every target and the 6x longest block is under 300 ms (it was 320-413); landscape still misses view-ready at 1x and 4x and just misses at 6x. Run-to-run spread is about +-25%, so the 6x landscape (18 ms) and the 6x block (292 vs 300) are inside the noise. **A2 is not complete.** Reminder: the targets are the Phase 2 figures plus 10%, chosen by me, not owner numbers (Q1 in the Stage 4A criteria was never answered).

**Remaining cause (measured, `chunkt.mjs` scratch measurement, 1x landscape):** the worker starts in 18 ms, but the first chunk arrives about 125 ms later and then chunks arrive roughly one per 55-65 ms per worker; with 2 workers 9 chunks take about 520 ms. Landscape needs **9 chunks** where portrait needs 6, so it needs 5 worker rounds instead of 3. Main-thread bake is not the cost (about 5 ms per chunk). Throttling the CPU mostly delays what runs on the main thread (art mode appearing, React, atlas handling), not the worker. The 200-290 ms long blocks at 4x/6x are main-thread start-up work; I have **not** profiled which function dominates (that needs a Chromium trace), so that cause is a hypothesis: atlas image decode and canvas creation plus React mount.

**Options, with risk and expected benefit (none applied):**

| Option | Expected benefit | Risk | Size |
|---|---|---|---|
| 1. Third worker when `hardwareConcurrency >= 6` (keep 2 on 4 cores) | landscape view-ready: 5 rounds to 3, about -150 to -200 ms at 1x on capable phones | more memory (each worker holds an atlas copy), contention with the main thread on 4-core phones, thermal; must be measured on a device | small |
| 2. Pre-warm the worker pool on the title screen / when the world mode is first reachable | removes about 100-125 ms of first-chunk latency from every entry | wasted work if the player never enters; must not start before the user can reach it | small |
| 3. Bake nearest chunks first and let the coarse stand-ins count as "painted" for the metric | no real speed-up; the first screen is already never blank, but the number would look better | **relaxes the measure, not the cost**; I would not do it without the owner choosing to redefine A2 | trivial but dishonest unless decided |
| 4. Profile the worker bake (about 55-65 ms per 8x8 chunk; distance transforms, noise grids, majority pass) and remove redundant passes | up to about 2x on bake if a hot spot exists (unmeasured) | bit-exactness: chunk output must stay identical (the terrain hashes enforce this) | medium |
| 5. Persist baked chunks (IndexedDB) keyed by map and geometry hash | repeat entries near-instant | invalidation complexity, storage quota, a new subsystem | large; **not recommended now** |
| 6. Trace the main-thread start-up block, then split or defer it (decode atlases off-thread with `createImageBitmap`) | could remove the 200-290 ms blocks at 4x/6x | needs the trace first | small once known |
| 7. Reduce landscape chunks by using the rule-8 camera's actual visible area plus a smaller preload ring | fewer chunks before "view ready" (9 to 6-7) | pop-in at the edges when walking | small |

Recommendation: do **1 + 2 + the trace for 6** as one small measured change if the owner wants A2 closed; they are independent of the renderer's design. Do not do 5. Treat 3 as an owner decision about the metric. The opening/awakening work (P1) does not depend on any of this.

## 4. Circular plaza experiment (`scripts/plaza-lab.mjs`, `art/screens/p0a/plaza_lab/`, `shapes.test.ts`)
**What exists in production after this change:** an *optional* `shapes` list on `BakeInput` and `ArtMap`, painted over the tile materials inside the baker before edges are rounded. No shipped map defines it, so every shipped bake is byte-identical (tested; the 12 baseline terrain-chunk hashes are identical; `shapes` is passed through the scene's bake input so workers receive it). It is not enabled anywhere and the plaza candidates are **not applied** to Millbrook or the mill map. Collision never reads shapes.
**Both variants** use the same 44x36 lab map, the same fountain sprite (128x76, solid 4x2 footprint), a stone disk of radius 5 tiles, a 2-tile dirt ring and four spoke roads, the same walkable grid (validated by the map kit: spawn open, one connected ring, no islands), and the real ArtScene with the existing artwork. Cameras are the game's real fit rule (`fitViewport`, orientation policy): portrait 390x664 shows 12.2 x 20.8 tiles; landscape phone 844x340 shows 26.4 x 10.6; the Claude viewer frame 750x290 shows 23.4 x 9.1.
Files: `compare_portrait.png`, `compare_landscape.png`, `compare_viewer.png`, `compare_overview.png` (left tile-approximated, right analytic), plus each variant alone and `metrics.json`.

| Measured on the real baker (stone disk edge, 180 directions) | analytic | tile-approximated |
|---|---|---|
| mean radius (target 160 px) | 160.6 | 161.8 |
| standard deviation | **1.3 px** | 8.1 px |
| min-max radius | **157-164 (7 px)** | 141.5-180 (38.5 px) |
| ring | one connected loop, width 64 +-12 px at every sampled angle | blocky stepped ring (a rounded square) |
| chunk bakes vs whole map (11 chunk layouts across all quadrants and boundaries) | pixel-identical | pixel-identical |

Findings. (1) The tile approximation reads as a rounded cross at radius 5; the analytic shapes read as a true circle at every camera size, with the existing cobble and dirt textures and organic edges intact. (2) The only artefacts: a small notch where a spoke road meets the analytic ring (the baker's edge rounding; fixable by letting spokes overlap the ring by half a tile), and the coarse stand-in used while a chunk is still baking ignores shapes (it shows the tile layout for a moment). (3) The fountain sprite is wide and flat (128x76) rather than round; it works in the disk but a round basin would suit a circular plaza better (an art question, not touched). (4) Cost: one extra pass over the bake window only for maps that declare shapes; not measured on a phone. (5) Tile variant honesty: radius 5 is the worst case for tiles; larger radii hide stepping.
**Decision needed:** adopt the analytic primitive (its geometry would join the chunk/cache identity, which is the map's bake input, so it is per-map data, not per-chunk state), keep tiles, or wait. Nothing is applied either way.

## 5. Documentation reconciliation
`docs/PROPOSED_AMENDMENTS_P0A.md`: proposed edits (RECONCILE / DECIDE / CODE) with exact current text; unresolved questions are not stated as canon.

## 6. Results of checks
See the final consolidated report in the conversation for the numbers of the last full run. Items not verifiable here: a physical phone; the Claude artifact viewer frame; thermal behaviour; anything involving the real Codex CLI.
