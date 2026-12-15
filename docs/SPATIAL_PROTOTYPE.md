# Spatial technical prototype: report (for owner review)

**Branch:** `claude/spatial-prototype` (from the stable `claude/gifted-planck-6qmw2c`). **Not merged.** The stable branch is untouched by the prototype.
**Scope built:** exactly the authorised list in `CLAUDE.md` ("Prototype scope (strict)"): one compact Millbrook with placeholder tiles, one enterable inn, movement, collision, interior/exterior transitions, tap and D-pad controls, the four existing Millbrook NPCs with deterministic schedules,
dialogue through the existing event engine, the inn calling `rest`, the market calling the existing merchant actions, saving and loading spatial position, compatibility with existing saves, and the menu UI and simulator unchanged. Nothing from the not-authorised list was started.

---

## 1. Architectural changes

**New system `src/systems/spatial/` (headless, no DOM):**
- `state.ts`: the hero's tile and nothing else, in `s.sys.spatial` (`{ v, map, x, y, facing, loc }`), created lazily. `reconcile` runs after every action and event choice (and on every view call), keeps the tile consistent with `s.location` (which stays authoritative), and **repairs a damaged, stale or reshaped block** instead of trusting it (audit fix).
- `maps.ts`: compiles a map from content (template expansion, collision grid, marks). `presence.ts`: NPC places as a **pure function of (NPC, calendar, content)**; no RNG, nothing saved. `world.ts`: `worldView`, `step`, `face`, `interact`, `planTap` (BFS tap-to-move). `actions.ts`: `spatial_talk` and `spatial_wait`, hidden unless a UI asks for them. `validate.ts`: ten validators.
- **Content types** (`tileset`, `map`, `mapTemplate`, `facility`, `presence`) in `src/data/schemas.ts`, and content in `src/data/spatial/`: Millbrook (32x22 ASCII settlement), an `inn_small` template (the inn is one entry), facilities `inn` (narrows the menu to `rest`) and `market` (`merchant_buy`, `sell_to_merchant`), four presence routines, and four short talk events (new content, see section 6).
- **UI `src/ui/world/`:** a `WorldRenderer` interface and a Canvas 2D `CanvasRenderer` (configurable viewport, integer scaling, offscreen static layer, procedural placeholder tiles and sprites, day/night tint, walk interpolation: **presentation state only**), a `MoveDriver` (tap, D-pad, keys to one engine `step()` per tick), panels (talk, facility with the existing Picker, sign, gate confirm, wait, no-map fallback), and `WorldScreen`. `Play.tsx` gets an **Explore** tab for mapped places; `Title.tsx` gets a prototype entry.
- **Tooling:** `scripts/spatial-smoke.mjs` (Playwright, 43 checks and frame timing), `scripts/build-single-file.mjs` (the whole game as one HTML page, no new dependency).

**Principles kept:** `RunState` is the only authoritative state. The renderer never decides position, NPC state, outcomes or time. Walking costs no game time. Gameplay goes through `doAction` / `choose`. A facility only narrows the existing menu. The UI never writes `RunState` (asserted by a test).

**Shared-engine changes that would need to be retained if the prototype is merged**
| Change | File | Note |
|---|---|---|
| Five new content types and `menuOnly` | `src/data/schemas.ts` | additive only |
| Random bot ignores `spatial_*` ids | `src/sim/bots/random.ts` (one line) | keeps the random bot's shuffled action list, and therefore every simulation, identical |
| The save-policy exception (already on the stable branch) | `CLAUDE.md` | `s.sys.spatial` is lazily created and needs no `SAVE_VERSION` bump |
| `storagePersistent` indicator | `src/ui/game/engine.ts` | UI only |
Nothing in `src/core/` changed. `SAVE_VERSION` is still 12.

## 2. Test and build results (final)
- `npx tsc --noEmit`: clean. **`npx vitest run`: 47 files, 699 tests pass** (628 on the stable branch; +36 headless spatial tests, +30 UI pure-function tests, +5 from the audit fixes).
- `npm run build`: succeeds. Bundle effect (gzip): `index` 182.2 to 198.5 kB (+16.3), `content` 429.4 to 432.2 kB (+2.8), `vendor` 57.8 to 58.2 kB, CSS 5.3 to 5.9 kB: **about +20 kB gzip in total.**
- `scripts/spatial-smoke.mjs`: **43 of 43 checks** (build, preview, iPhone 13 profile; Explore opens; walking; inn door both ways; bed panel and `rest` through the engine; Talk opens the existing event card; input locked while an event is open; **position restored after reload and Continue**; Actions and Map tabs still work; gate confirm; no-map fallback; no page or console errors). Re-run by me after review and again after the audit fixes.
- **Simulator parity:** 24 simulated lives (12 `sensible_wizard`, 12 `sensible_swordsman`, same seeds, meta unlocks on) are **record-for-record identical** between the stable branch and the prototype.
- **Independent audit (Opus `code-auditor`):** no critical or high findings; three medium, all fixed (a damaged or stale spatial block could strand the hero or crash the screen; the Wait action was offered in every location; the title button overwrote the Continue save with one tap) plus the low items listed in section 6.
- Tests cover: movement, collision (terrain, objects, NPCs), doors and gates, interaction through the existing actions, deterministic schedules (also across save and load), save and old-save compatibility (all 20 v11 fixtures), damaged blocks, the position/location desync fuzz, positive and negative validators, tap-path planning, and renderer separation in both the headless layer and the UI.

## 3. Technical limitations
- **Only Millbrook is mapped.** Its three gates lead to places without maps; travelling there uses the existing menu and shows a "no map yet" panel. Returning arrives at the gate you left by.
- **Placeholder art only** (procedural colours and simple shapes), no sound, no animation beyond a 2-frame walk and shimmering water.
- **Portrait-first layout**; landscape and desktop work but are not tuned (side margins from integer scaling; 250 CSS px reserved under the canvas). The renderer's viewport is configurable (`?view=WxH`), not hard-coded.
- **Time:** the prototype keeps the existing 22.5-day block clock; the visible hour changes mainly through the Wait action. The calendar redesign is a recorded future requirement (`DIRECTION_PLAN.md` section 17).
- **Idle redraw** is about 8 per second while the page is visible, even indoors (a possible battery cost; not measured on a device).
- Generated residents are not placed (only the four named NPCs are); NPCs can end up on a door-arrival tile in edge cases (a hero waiting on an inn seat when its occupant arrives); neither is validated against yet.

## 4. Performance measurements and conditions
**Conditions:** headless Chromium 158 on a cloud machine with **software rendering (no GPU)**; the production build served by `vite preview`; 10 seconds of continuous D-pad walking; iPhone 13 profile (390x844, device pixel ratio 3, touch) and a 360x740 Android profile; CPU throttled with the DevTools protocol (1x, 4x, 6x). Integer scale 3 (canvas 320x240 CSS px, backing store 960x720).

| Device profile | CPU | Frames | Frame interval p50 / p95 / max (ms) | Frames over 33 ms | Draw time p50 / p95 / max (ms) |
|---|---|---|---|---|---|
| iPhone 13 | 1x | 655 | 16.7 / 16.8 / 16.8 | 0% | 0.1 / 0.3 / 6.9 |
| iPhone 13 | 4x | 657 | 16.7 / 16.7 / 16.8 | 0% | 0.4 / 1.0 / 6.6 |
| iPhone 13 | 6x | 657 | 16.7 / 16.7 / 16.8 | 0% | 0.6 / 1.6 / 6.5 |
| Android 360x740 | 1x | 655 | 16.7 / 16.7 / 16.8 | 0% | 0.1 / 0.2 / 7.0 |
| Android 360x740 | 4x | 656 | 16.7 / 16.8 / 16.8 | 0% | 0.7 / 1.3 / 7.4 |
| Android 360x740 | 6x | 658 | 16.7 / 16.7 / 16.8 | 0% | 0.8 / 1.7 / 7.5 |

A steady 60 fps with no long tasks; the 16 ms budget is used to a few percent. **What this does not prove:** real iOS or Android raster and compositor cost, thermal throttling, memory pressure, touch hardware latency (headless touch to next frame was an upper bound of about 50 to 65 ms), heavier scenes (lighting, particles), or Phaser/Pixi. **That is why a real-phone test is required before large-scale work.**

## 5. How to run and test it on your iPhone
**Option A (easiest): the private artifact.** Open **https://claude.ai/artifact/XjgnWjndhE64b9Ttn9dMu9** in the Claude app on your iPhone (you must be signed in; only you can see it). It is the whole game as one page, rebuilt from this branch.
1. On the title screen, read the line **"Saves: kept in this browser"**. If it says **TEMPORARY**, the viewer blocks storage and the save test cannot work; tell me.
2. Tap **Spatial prototype (Millbrook)**. (If you already have a Continue save it asks you to tap a second time, because it replaces it.) The game starts at 10:00 in Millbrook, on the **Explore** tab.
3. **Move:** tap any tile (you walk there), or use the D-pad (hold to keep walking). **A** interacts with whatever you face. **Wait** moves the clock (try "until 18:00" and watch people go to the inn).
4. **Things to try:** walk into the inn (top-left building's door), then use the bed (A while facing it: Rest, which costs the engine's own 23 days); tap an NPC and press Talk (an event card appears); use the market stall; read the sign; walk onto the east, west or south edge to see the travel confirm and the no-map fallback.
5. **Save/load:** walk somewhere, close the page (or force-quit the app), reopen the link, tap **Continue**: you should be where you were.
6. **Please judge:** touch responsiveness, movement controls, performance (any stutter), screen layout, readability, interaction controls, interior transitions, dialogue, saving and loading. Notes on anything odd are the most useful result.

**Option B (needs a computer on the same Wi-Fi):** `git fetch origin claude/spatial-prototype && git checkout claude/spatial-prototype && npm ci && npm run dev -- --host`, then open `http://<the computer's address>:5173` in Safari on the phone.
**Rebuild the single page:** `node scripts/build-single-file.mjs` (writes `dist-single/arcane-life-spatial.html`).

I checked the page in a viewer emulation (it loads cleanly, saves reported as persistent), but that is **not** the iPhone app; behaviour there is what you are testing.

## 6. Known issues and unresolved decisions
**Known issues**
- Resting at the inn uses the existing `rest` action: it takes a whole 22.5-day block and lands the clock at the start of the next one. That is engine behaviour, shown honestly in the panel ("23 days"), but it will feel odd for a bed. It belongs to the calendar redesign.
- Every ordinary life that is in Millbrook (including a child) opens on Explore, which hides the resource bars while that tab is open. Acceptable on the branch; needs a decision before any merge.
- The talk events (`src/data/spatial/talk_millbrook.content.ts`, four events, +1 relationship, 6-season cooldown) are **new content**; the authorised scope said "dialogue through existing events". They use the existing event engine, but the text is new.
- A recorded-message log strip is hidden in Explore (messages appear as toasts; the Log tab keeps history).
- `scripts/spatial-smoke.mjs` needs `playwright` (not in `package.json`) and defaults its screenshot folder to a session scratch path.
- The artifact page logs a harmless service-worker registration error (service workers are not allowed in a single page).

**Unresolved decisions (also in `SPATIAL_APPROACH.md` and `DIRECTION_PLAN.md` section 17):** the calendar redesign and what a bed should do; discovery-based travel; whether the Explore tab should become the default for all mapped places; art direction and portrait scope; the map-authoring tool evaluation (including a Tiled importer) before large-scale production; whether `spatial` state should follow a successor (currently not: the tile is personal); the real-device results.

## 7. Recommendations for the playable vertical slice
1. **Do not start it until you have tested this on the phone.** If touch or layout is wrong, fix that first.
2. **Keep the architecture** (headless layer, derived state, facilities that only narrow the menu). It held up: no engine change was needed, and the simulator is unaffected.
3. **Build the slice on the same pieces, in this order:** the calendar and time-scale work the academy needs (days, weeks, terms), then Aldermere (the road, the Royal Arcanum campus, the examination hall) and one Greywood Hollow floor, then a minimal interactive combat wrapper over the existing resolver, then the age-10 start. Each is a separate authorisation.
4. **Replace placeholders deliberately:** settle art direction first, then add the asset pipeline (`public/` atlas files, service-worker precache, an asset loader) and a fixed non-scrolling play layout.
5. **Evaluate map tooling before authoring more maps** (Tiled importer or a preview/editor), and add the validators the audit suggested (anchors on door tiles, shared anchors, per-hour overlaps).
6. **Add real-device profiling to the slice's acceptance criteria**; keep PixiJS as the fallback only if that profiling shows a need.

## 8. Fix after the first real-device test (the "dark and frozen" report)

**Symptom (iPhone):** after talking to two NPCs the world went dark and nothing responded.

**Reproduced** in a phone-profile browser. Root cause, in three parts:
1. The Talk panel listed every engine action that named that NPC, including **Spend time with...** (a whole 22.5-day planning block). The second tap landed on it; a block shifts the clock by 12 hours, so 10:00 became 22:15. The darkness was the correct night tint.
2. At night every NPC is indoors, so the panel's subject was gone and the panel rendered nothing.
3. The panel *state* was still `interact`, and the controls treat any open panel as "block input". So the screen showed an empty world with dead controls: a stale state, not darkness, froze it.

**Fixes (no workaround):**
- `spatial_talk` now costs **0 minutes** (it had inherited the 15-minute quick-action default, so six chats cost 90 minutes).
- The talk panel offers only short actions (15 minutes or less, `TALK_PANEL_MAX_MINUTES`). Long engagements (Spend time with, Take an apprentice) stay in the Actions tab, where their cost is the headline.
- `src/ui/world/panelState.ts`: a panel with nothing in front of the hero no longer counts as open (`livePanel`), and the screen also clears it. Choosing any entry closes the panel first.
- Darkness remains purely visual and never gates movement.

**Regression tests (6, `spatial.test.ts`):** consecutive conversations cost no time and leave movement free; the talk panel never offers long actions; day to night with nobody about leaves walking, waiting and interaction working and the village returns by morning; a whole planning block never strands input; a panel whose NPC has gone does not block input; resting at the inn lands on a usable morning. Totals: 47 files / 705 tests, smoke 43/43.

**Open issue (owner, mobile review):** the inn's `rest` costs a whole 22.5-day planning block, inherited from the abstract calendar; it is not appropriate for ordinary accommodation. Recorded for the future calendar and action-duration redesign (see `docs/UI_DIRECTION.md` section 10); not changed here.
