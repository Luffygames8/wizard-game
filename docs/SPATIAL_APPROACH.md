# Spatial RPG: technical approach (DRAFT FOR OWNER REVIEW)

**Status:** evaluation only. Nothing here is implemented, no renderer has been installed, and no repo code was changed to produce it. This document answers the owner's
request for: the technical approach, a renderer recommendation, the map-authoring workflow, the architectural changes, and the scope of a small technical prototype.

**How it was produced.** Two read-only consultations (an Opus `game-architect` design pass over the engine, and a `world-ui-developer` analysis of the React/PWA layer plus a
dependency-free Canvas 2D benchmark run outside the repo), the npm registry's published metadata for the candidate libraries (metadata only, nothing downloaded), and my own
read of the code. **Evidence is labelled** in this document: *[measured]* (run in this session), *[registry]* (published npm metadata), *[code]* (read from this repo),
*[reasoned]* (argued from the above), *[not verified]* (library behaviour from general knowledge, not checked here).

---

## 1. Recommendation in brief

1. **State.** The engine's `RunState` stays the only authoritative state. A new system, `spatial`, stores only the hero's tile position (`map`, `x`, `y`, `facing`, and the
   location it was last reconciled to). Maps, NPC positions, interactables and lighting are **derived** from content plus the clock, never saved, never owned by a renderer.
2. **Time.** Walking costs no game time. Time passes only through actions (as today). Crossing a route gate calls the existing `travel` action, which charges the existing
   travel minutes. NPC schedules are a pure function of (NPC, calendar). An explicit "wait" action lets the player change the hour.
3. **Gameplay.** The spatial layer never decides what is allowed. Every effect goes through `doAction` / `choose`. A building or object only **narrows the view** of the existing
   action menu. The menu UI, the simulator and the bots keep working unchanged.
4. **Renderer.** **Plain Canvas 2D behind a thin `WorldRenderer` interface**, for the technical prototype. This **reverses my earlier lean toward Phaser**; the reasons are in
   section 5. The interface keeps PixiJS (first choice) or Phaser available if real-device profiling or new needs justify them.
5. **Maps.** Compact ASCII grids in zod-validated content files, with parametric building templates, so most interiors are one line. A Tiled importer is a later adapter to the
   same schema, only worth building once art exists.
6. **Prototype.** One compact settlement (Millbrook), one enterable inn, four NPCs with simple schedules, dialogue through existing events, one interaction that calls an existing
   action, touch controls, and save/load of position. Section 8. It uses procedurally drawn placeholder tiles, so it needs no art and no service-worker change.

**Decisions I need from you are in section 10.**

---

## 2. What the existing architecture gives and lacks

**Helps** *[code]*
- The engine is UI-independent and headless: the simulator drives it through `actionMenu` / `doAction` / `choose`. A map can be a second front end.
- Locations already carry `services` (market, inn, forge, `academy:<id>`, `guild:<id>`, temple, library...), and NPCs carry a `location` and `events`. These map directly to buildings and people.
- Events, event decks, `$npc` binding, relations, cooldowns and `once` already implement conversation and discovery. Dialogue can reuse them.
- Modes (academy, dungeon, childhood, victory) already gate actions inside `doAction`, so a spatial layer inherits those rules for free.
- React overlays (`EventModal`, `Sheet`, `CharSheet`, toasts) are `position: fixed`, so they layer above a canvas without changes *[code: `styles.css`]*.

**Lacks** *[code]*
- No spatial state at all: a location is a graph node (22 of them) with slot-cost edges. There are no coordinates, maps, doors or NPC positions.
- The calendar is coarse: one planning block is 22.5 days, most actions cost a block, quick actions 15 minutes, and a travel unit costs 6 days. A per-footstep tick would be noise.
- The play screen is a vertical scroller with a tall header. A canvas-first screen needs a fixed, non-scrolling layout.
- The block labels `dawn / day / dusk / night` name 22.5-day blocks, which will contradict a visible hour-based day and night.
- `public/sw.js` caches lazily; nothing is precached, so tilesets and maps would be offline only after being visited once.

---

## 3. Architecture

### 3.1 State (`s.sys.spatial`, a new system `src/systems/spatial/`)
*I use `spatial`, not the architect's `world`, because `src/data/world/` already means the regional content.*

- **Saved:** `{ v: 1, map, x, y, facing: 'n'|'s'|'e'|'w', loc }` where `loc` is `s.location` when last reconciled. Nothing else.
- **Derived each time, never stored:** the compiled map (tiles, collision, doors); NPC positions; interactables and whether they are enabled; lighting (from `calendar(s).hour`);
  the camera target; input lock (while `s.pending` or `s.victoryChoice`); walk tweens and idle animation (renderer only).
- **Source of truth:** `s.location` stays authoritative, because decks, services and about twenty gates read it. Invariant: the current map belongs to `s.location`.
  The spatial layer changes `s.location` only by calling `doAction('travel', { to })`.
- **Reconciliation:** many non-spatial paths also move the hero (the `travel` effect in events, menu travel, academy enrolment, delve start, succession). A post-action hook
  (`spatial:reconcile`, run inside `afterChange` after every action and event choice, and on load) fixes the position to the arrival point if the location changed. It does
  nothing when `s.sys.spatial` is absent, so bots and the simulator never create it.
- **Old saves:** the block is created lazily from `s.location`; old code ignores it. **No `SAVE_VERSION` bump** is needed unless an existing field changes (section 10, decision 4).
- **Locations without a map** fall back to today's menu screen, so rollout can be one location at a time.

### 3.2 Time
- Steps, doors and interior changes cost **0 minutes** (walking between facilities is as free as switching menu tabs today, so balance is unchanged).
- A **route gate** asks to travel; confirming calls `doAction('travel')`, which charges `travelMinutes`, applies fatigue, discovery and the road-event roll.
- **Actions** keep their own durations; the calendar advances only inside `advanceMinutes` via `doAction`, so season hooks and upkeep are untouched.
- A new **`spatial_wait`** action (1 hour, until morning, until evening) lets players move the clock to find someone. It gains nothing, like `end_season`.
- **Reserved:** an optional `minutesPerStep` on a map (default 0, unused in the prototype) if wild maps ever charge walking. It would accrue into an owed counter flushed by an engine
  action, never by the renderer.
- **Modes:** facilities and gates query `actionView`, so `modeAllows` refuses travel in academy term or inside a dungeon with its existing message. No special code.

### 3.3 NPCs
- The `NPC` content schema is unchanged. A new `presence` content type gives named NPCs a home anchor and an optional routine: `{ id, home, routine: [{ hours, days?, seasons?, cond?, map, anchor }] }`.
- **`npcPlace(s, id)` is a pure function** of (the NPC's runtime state, `calendar(s)`, content): no RNG, nothing saved. If the NPC is not at `s.location` or is dead, they are absent.
  Otherwise the first matching routine entry, else home, else a role-tagged anchor chosen by `hash(npc:day)` (not the run RNG).
- Generated NPCs, companions and echoes need no content. If there are more NPCs than anchors the surplus are "indoors": not drawn, still reachable from the people list.
- **Talking** calls a new quick action `spatial_talk`, which draws an event from new deck keys (`talk:<npcDef>`, `talk:role:<role>`) and starts it with `$npc` bound, reusing cooldowns,
  `once` and relations. Existing `NPC.events` stay behind their current gates (secrets) and are not bypassed. A flavour "bark" is chosen by hash and is presentation only.

### 3.4 Buildings and objects call existing actions
| Interactable | Engine call |
|---|---|
| `door` | none (changes position only; optional `cond` for rooms opened by qualification or story) |
| `exit` (route gate) | `actionView('travel')`, then `doAction('travel', { to })` |
| NPC | the Talk panel: `spatial_talk`, plus every menu entry whose params name that NPC |
| `facility` (a forge, a guild desk, an academy hall, a market stall, an inn) | `actionMenu(s)` filtered by the facility's definition; the chosen entry calls `doAction(id, params)` |
| `inspect` | `spatial_inspect`, which starts a `once` event (discoveries) |
| `sign`, `dungeon` | text; a dungeon mark is a facility filtered to that dungeon's actions |

**Rule:** the spatial layer may hide or narrow but never refuses what the engine allows, except for physical reach. **No opening hours** unless they are engine-side availability, so bots see
them too. Actions with no natural place (self, gear, planning) live in a Journal menu (today's action panel), and a test asserts every action is reachable from some facility, NPC or the Journal.

### 3.5 The boundary with the renderer
```
 RunState (authoritative) ── spatial system (headless, pure TS) ── WorldView snapshot ──► Renderer (draws, emits intents)
        ▲                          step / face / interact                                   │
        └────────────── doAction / choose (via the existing act() path) ◄── React panels ◄──┘
```
- **Headless layer** (no DOM): `ensureSpatial(s)`, `worldView(s)` (memoised), `step(s, dir)`, `face`, `interact(s)` (read-only; returns what to open), `npcPlace`.
- **Renderer interface:** `mount`, `setMap`, `update(view)`, `animateStep`, `onIntent(up|down|left|right|a|b)`, `destroy`. React owns the panels. The canvas draws and emits intents only.
- **Autosave** on map change, on interaction and on `visibilitychange`, not on every step.
- **Later, same layer:** dungeon rooms derive their maps from the existing delve state (floor, room kind, theme); room exits call the existing dungeon actions. Interactive combat is an
  encounter interaction handing off to a battle scene that wraps the existing resolver through an engine action. Encounter rolls must use `withDerivedRng` keyed on saved counters.

### 3.6 Registry and file impact
- A system with `install()` through `registry.ts`; private state under `s.sys.spatial`; imports only `../../core`. Content auto-loads from `src/data/**`.
- **Shared-foundation edits (main session only):** `src/data/schemas.ts` (new content types: `tileset`, `map`, `mapTemplate`, `facility`, `presence`). That is the only required one.
  Optional: a `registerContentValidator` hook in `registry.ts`/`boot.ts` so map validation shows in boot issues. One simulator tweak: exclude `spatial_*` ids from the random bot, so its
  shuffled action list (and therefore every random-bot run) does not shift.

---

## 4. Evaluating the candidates against the owner's requirements

Candidates: **Canvas 2D** (our own thin layer), **PixiJS 8** (+ `@pixi/tilemap`), **Phaser 4**, and smaller engines (Excalibur, Kaplay, melonJS). Registry facts *[registry]*:
Phaser 4.3.0 (MIT, updated 2026-12-10), PixiJS 8.23.0 (MIT), Excalibur 1.0.1 (BSD-2), Kaplay 3001.0.19 (MIT), melonJS 20.20.0 (MIT), `@pixi/tilemap` 5.0.2 (MIT), Kontra 10.0.2 (last
updated 2024). npm "unpacked size" is **not** bundle size and is not used here; **bundle sizes of Phaser and Pixi are unmeasured** because measuring them would need installing them.

| Requirement | Canvas 2D (own layer) | PixiJS 8 (+ tilemap) | Phaser 4 |
|---|---|---|---|
| Fits React + TypeScript | Plain TS module, no lifecycle of its own *[reasoned]* | Library with its own ticker/stage; needs mount glue *[not verified]* | Own game loop, scene system and state; needs mount glue *[not verified]* |
| Mobile performance | **Measured: 60 fps held at 4x and 6x CPU throttle on a 20x15 scene with 30 sprites; about 0.3 ms/frame unthrottled, 1.2-1.7 ms throttled** *[measured, headless/software]* | WebGL/WebGPU; expected comfortable *[not verified]* | Expected comfortable *[not verified]* |
| Touch controls | We write them (a D-pad and tap handling; about 200 lines) | Input events exist; D-pad still ours *[not verified]* | Input system exists; D-pad still ours *[not verified]* |
| Tile-map rendering | We write it (a few hundred lines; a static layer can be cached) | Needs `@pixi/tilemap` | Built in (Tiled JSON loader) *[not verified]* |
| Sprites and animation | We write it (small for 4-direction, 2-frame) | Built in | Built in |
| Collision and movement | **Ours regardless** (grid logic lives in the headless layer) | Ours | Ours (its physics is not needed for grid movement) |
| Building entrances, interiors | **Ours regardless** (map warps in the headless layer) | Ours | Ours (its scene switching is optional) |
| NPC placement, schedules | **Ours regardless** (a pure function of the clock) | Ours | Ours |
| Interactions, dialogue, actions | **Ours regardless** (engine calls; React panels) | Ours | Ours |
| Camera | Trivial for grid maps | Built in | Built in |
| Asset management | Small loader (atlas PNGs, JSON); no art needed for the prototype | Asset loader built in | Asset loader built in |
| Maintenance and risk | No dependency; we own about 1,000 lines | Dependency; renderer-only | Large dependency; a major version just moved (4.x); risks a second owner of state |
| Map authoring | Our zod-validated format (section 6) | Our format or Tiled via a loader | Tiled-native |
| Game clock integration | None needed beyond the headless layer | Same | Same; risk: its own timers and scenes can grow a second clock |
| Save/load | Position only, in `RunState` | Same | Same; risk of scene-owned state |
| Dungeons and combat later | Same layer plus a battle scene | Same | Same |
| Reusable systems for more settlements | **The headless layer and content format are the reusable part** | Same | Same |

**The decisive observation** *[reasoned]*: almost every row marked "ours regardless" is the *hard* part, and it lives in the headless spatial layer whichever renderer is chosen. What a
library adds is a tilemap loader, sprite animation, a camera, an asset loader and input, which are the **easy** parts at this scale (grid movement, no physics, roughly 30 entities).
A library's other features (scenes, physics, tweens, audio) either duplicate the engine (scene state, the clock) or are not needed. The owner's strongest requirement, that no
renderer owns gameplay state, is *easier to keep* when the renderer is as small as possible.

**What was and was not measured** *[measured]*: a dependency-free Canvas 2D scene (20x15 tiles of 16 px, a 100x100 map, 30 animated sprites, 8-frame water, integer scaling) in headless
Chromium with software rendering, under CPU throttling of 4x and 6x with an iPhone 13 profile. Per-frame main-thread cost about 0.3 ms unthrottled, 1.2 ms at 4x, 1.7 ms at 6x
(naive per-tile atlas draws); caching the static layer cut it to about 0.1 ms. Dropped frames at most 0.3%, from single hitches. Simulated touch to next frame about 50-65 ms in headless
Chromium (an upper bound with CDP overhead). **This does not measure Phaser or Pixi, real iOS/Android GPU and compositor cost, thermal throttling, heavier scenes (lighting, particles, many layers), or React
running beside the canvas.** Scripts and raw output are in the scratchpad (`bench/bench.html`, `bench/run.js`, `bench/results.txt`).

---

## 5. Renderer recommendation and what would change it

**Recommendation: Canvas 2D behind `WorldRenderer`, for the technical prototype.**

*Why this differs from my earlier lean toward Phaser.* That lean assumed a library saved real work. With the architecture above, the work a library saves is small, and the work it would
*add* is real: a second lifecycle and a second place where state, timers and scenes can live, in a project whose owner has made single authoritative state a hard requirement. The measured
headroom also removes the performance argument for a GPU library at this scale.

**Conditions that would change the choice** (each is checkable in the prototype):
- Real-device profiling (a real iPhone and a real mid-range Android, not headless) shows missed frames. Then try **PixiJS first** behind the same interface (renderer-only, smallest change).
- A requirement arrives that Canvas 2D handles poorly: dynamic lighting or shaders, large particle effects, or many hundreds of entities.
- The cost of the small pieces we write (tilemap, animation, camera, input, loader) grows past what the prototype estimates (section 8).
- Phaser would be considered only if we decide we want its scenes, tweens, audio and Tiled loader as a package and accept the second-lifecycle risk.

**Cheap to reverse:** the renderer is about a thousand lines behind one interface. The expensive, durable work (the headless layer, the map format, the validators, the content) does not change if it is swapped.

---

## 6. Map authoring workflow

### 6.1 Format
Compact **ASCII grids** in zod-validated `*.content.ts` files (the existing content pipeline), with letter marks for doors, exits, spawns, anchors, facilities and interactables, so authors never type
coordinates. Reasons: maps are small (GBA scale); it diffs and reviews well; agents author ASCII reliably (they cannot drive a GUI editor); no art is authorised, so placeholder tiles suffice;
and the zod schema is the contract that a Tiled importer can feed later.

```
   id: 'millbrook_inn', template: 'inn_small', location: 'millbrook',
   params: { facilities: ['inn'], keeperRole: 'innkeeper' }          // a real interior in one entry
   rows: ['######## ', '#K..F..# ', '#......# ', '#..B...# ', '###D#### ']   // a unique map: K anchor, F facility, B bed, D door
```
- **`tileset`**: character -> `{ kind, solid, water?, door?, sprite? }`.
- **`map`**: `kind` (settlement, interior, route, wild, dungeonRoom), `location`, `rows`, `marks`, optional `template` + `params`.
- **`mapTemplate`**: a grid with parameter slots (keeper anchor, facility slots, size variants), so an inn, shop, house, guildhall or academy hall is data, not a hand-drawn map. Exterior building
  stamps (footprint plus a door letter) are templates too, placed into a settlement grid.
- **`facility`**, **`presence`**: as in section 3.

### 6.2 Efficiency
- A templated interior is one entry. A unique interior is about 12x10 characters. A settlement exterior is about 32x24 characters plus stamps.
- A **map preview script** (dev tool, outside the build) renders any map to an HTML or text view for review, so authors and reviewers see the result without a renderer.
- **Tiled later:** a dev-time importer that emits the same schema, for hand-decorated outdoor maps once there is art. It is an adapter, not a dependency of the game.
- **Assets:** map text lives in `src/data` (it is tiny; a few dozen maps add tens of kB to a 430 kB-gzip content chunk). **Images, atlases and audio live in `public/`**, fetched and cached by the
  service worker, never bundled, so the content chunk does not grow with art.

### 6.3 Validators (run in tests, and surfaced at boot if the optional hook is added)
1. Rows rectangular; every character in the tileset; every mark used exactly once.
2. Every door pairs and round-trips; the arrival tile is walkable.
3. Every exit target is a graph neighbour; every graph neighbour of a mapped location has an exit (or is explicitly menu-only).
4. Every service in a mapped location's `services` is covered by a facility on one of its maps.
5. Breadth-first search from the entry spawn reaches every interactable and every anchor.
6. No anchor or spawn on a solid tile.
7. Presence entries reference existing NPCs and anchors on the right location.
8. Facility patterns match at least one registered action; every registered action is covered or whitelisted.
9. Exactly one entry map with a spawn per mapped location.
10. **Budget report** (not a failure): interiors per location against the guideline in `DIRECTION_PLAN.md` section 8, and the purpose test (every interior has a facility, presence, inspect or narrative tag).

---

## 7. Integration with the React app (from the UI analysis)

- **Mount:** a `<WorldView>` inside `.app.play` in `Play.tsx`, first replacing or sitting above the `map` tab. The header stays. Delves stay text-only at first.
- **React and the render loop:** the canvas element renders once with no changing props. One `requestAnimationFrame` loop (StrictMode-safe) reads a cheap revision counter and rebuilds the
  snapshot only on change; the existing `act()` path calls `view.invalidate()` after autosave. The loop never writes to `RunState`. Cosmetic state (camera easing, walk interpolation, animation frames) lives in the view.
- **Overlays need no change:** dialogue still goes through `s.pending` and `choose`; `EventModal`, `Sheet`, `CharSheet` and toasts layer above the canvas. Input pauses while a modal, picker or `s.pending` is open.
- **Mobile controls:** tap-to-move as the primary control (one thumb, no occlusion), an optional virtual D-pad (52 px or larger, offset by `env(safe-area-inset-bottom)`), swipe not recommended (it conflicts
  with scrolling and iOS edge gestures). `touch-action: none` and `user-select: none` on the canvas and pad, with `{ passive: false }` and `preventDefault`, instead of changing the global viewport meta (which would hurt the text screens).
- **Scaling:** a logical 320x240 viewport (20x15 tiles of 16 px), integer scale `k = floor(min(innerW*dpr/320, availH*dpr/240))` (k = 3 on an iPhone 13 and on a 360x740 Android), `image-rendering: pixelated`,
  `imageSmoothingEnabled = false`, CSS size exactly `W*k/dpr` (check fractional DPR), integer camera positions. **Portrait only** (the manifest already says so); landscape gives k = 1 or 2.
- **Layout work:** `.main` is a scroller and the header is tall, so a canvas-first screen needs a fixed non-scrolling layout with the action list in a sheet and the bars collapsed into the character sheet.
  Use `dvh` instead of `vh` for modals on iOS.
- **PWA (later, not needed for the prototype):** generate a precache manifest at build time, precache the atlas and first-area maps, version the cache and evict old entries, request persistent storage,
  and put a renderer library (if ever added) in its own lazily imported chunk. Current build *[measured]*: `content` 1,392 kB (429 kB gzip), `index` 545 kB (182 kB gzip), `vendor` 197 kB (58 kB gzip); about 669 kB gzip of JS in total.
- **Audio:** none today. Create the `AudioContext` lazily and resume it on the first pointer-up (iOS), and expect it to suspend after backgrounding.
- **Battery:** pause the loop on `visibilitychange` and when a modal is open; idle at a low rate when nothing moves.
- **Testing:** Playwright with the `iPhone 13` profile; expose a `window.__arcane` test API (`snapshot()`, `step(dir)`, `tapTile(x, y)`, `setTime(ms)`, `fps()`) behind a flag, and assert on `RunState` rather than pixels, with golden screenshots only for smoke checks.

---

## 8. The technical prototype (proposed; not authorised)

**Purpose:** validate the rendering architecture, the spatial interaction model and the integration with the existing engine before any large-scale map work. It is **not** the vertical slice.

**Millbrook** *[code]*: a tier-1 town with three services (market, inn, temple), three connections, and four named NPCs (Reeve Martha Hollis, Odo Brakes the merchant, Wren Ashby the herbalist, Old Bramble Kettering the tamer).

| Required by the owner | In the prototype |
|---|---|
| A compact settlement | One settlement map (about 32x24) with about 8 decorative buildings |
| Player movement | Grid movement, 4 directions, facing |
| Mobile controls | Tap-to-move and a virtual D-pad with A/B; keyboard on desktop |
| Collision boundaries | Solid tiles from the tileset; NPCs block on their tile |
| At least one accessible building | The **inn**, from the `inn_small` template |
| Interior/exterior transitions | Paired doors with a short fade, arrival on the door tile |
| Several NPCs | Four (the named ones above, plus a generated one), each with a home and a simple day/night routine |
| Dialogue | `spatial_talk` draws a `talk:` event through the existing event engine; shown in the existing `EventModal` |
| An interaction that invokes an existing gameplay action | The inn's bed calls **`rest`**; the market stall opens the existing merchant actions (**`merchant_buy`**) |
| Save/load of spatial position | `s.sys.spatial` restored exactly after reload; verified by test |

Also in the prototype: one **route gate** calling `travel` to a neighbour (which falls back to the menu, since that neighbour has no map), a minimal `spatial_wait`, the world-clock hour shown in the HUD, and
**procedurally drawn placeholder tiles** (no art, no PNG assets), so **no service-worker or build-config change is needed.**

**Explicitly out of scope:** combat, dungeons, the education system, the Fourth Crown, start age 10, art, sound, more than one settlement, Tiled, the PWA precache.

**Acceptance criteria:**
1. All of the owner's items above work in a built page on a phone-size viewport (Playwright, iPhone 13 profile) and on a real device if the owner can test one.
2. The headless layer passes its tests with no DOM: save/load restores position exactly; `npcPlace` is deterministic across a reload; every door round-trips; every service in Millbrook is covered; breadth-first reachability; the desync fuzz test
   (random steps, actions and choices; after each, the map belongs to `s.location`); the menu-parity test (nothing unreachable, nothing the engine refuses).
3. The simulator is unaffected: the full test suite stays green and a fixed-seed `sensible_wizard` run produces identical metrics before and after.
4. `s.rng` is unchanged by movement, `worldView` and `interact`.
5. The frame budget on a throttled phone profile matches the benchmark's headroom, **and** a real-device check is recorded (or flagged as not done).

**Rough size** *[reasoned estimate, not a measurement]*: the headless spatial system about 700-900 lines; the renderer and controls about 600-800; maps, templates and presence content about 300 lines; tests about 600. The prototype is a feature branch,
merged only after the owner's review. The headless layer and map format are production-intent; the renderer is replaceable.

### Prototype versus vertical slice versus later
| | Technical prototype | Vertical slice (a playable RPG) | Later |
|---|---|---|---|
| Place | Millbrook, one inn | Millbrook, the road, Aldermere's academy and exam hall, Greywood Hollow | Region by region |
| Systems shown | Movement, doors, NPCs, talk, one action, save | Age-10 start, exam, progression, a fight, inventory and equipment, events, save/load | Everything else |
| Art | Placeholder (procedural) | First real pixel art | Full direction |
| Engine changes | `spatial` system, new content types | Divisions/exam (separate authorisation), combat wrapper | Dungeons from delve state, interactive combat, `minutesPerStep` wilds |
| Infrastructure | none | Asset loader, service-worker precache, fixed play layout | Optional Tiled importer |

---

## 9. Risks

1. **State desync** between the map position and `s.location` (many non-spatial paths move the hero). Mitigated by one-directional authority, the post-action reconcile and the fuzz test.
2. **Time feel.** A frozen clock while walking means no visible day cycle during exploration unless the wait action and hour display make it legible. A design call (decisions 1 and 2).
3. **Hidden gating drift.** Any map-only rule (a door locked by time, a keeper absent) would split menu and bot behaviour. Forbidden by rule, checked by the parity test.
4. **Authoring cost.** Templates keep interiors to one line, but the real cost is unknown until the prototype and slice measure it. No map-count target (owner decision).
5. **Performance beyond the benchmark.** Headless and software-rendered only. Real-device validation is required before the choice is considered confirmed.
6. **`actionMenu(s)` is expensive** (about 170 actions' option providers). Call it on interaction only; memoise `worldView`.
7. **Scope creep through consolidation.** Merging services into buildings may tempt renaming service ids, which would need a save bump. Keep ids.
8. **Layout.** The play screen's structure must change to a fixed, non-scrolling layout; that is a visible redesign of the main screen and needs its own review.

---

## 10. Decisions (resolved by the owner) and the requirements they add

1. **Walking and time:** ordinary walking in settlements and buildings, browsing and ordinary NPC talk consume **no game time**; travel between settlements keeps consuming travel time through the existing `travel` action; a
   **wait action** advances time deliberately; studying, training, research, resting, travelling and longer commitments consume appropriate time. The prototype keeps the existing time system.
2. **Calendar (future architectural requirement, not in the prototype):** the 22.5-day dawn/day/dusk/night blocks do not suit the finished game. Eventually a recognisable calendar of days, hours, seasons, years and character ages;
   NPC schedules that follow understandable daily routines; and **multiple scales of time progression** so that nobody plays thousands of individual days: minutes and hours for ordinary activity, days for travel, rest and assignments,
   weeks for structured training, months for academic terms and long projects, longer commitments for life progression. An academy student can live individual days in detail **or** commit to a longer period of structured study, with
   meaningful events and decisions interrupting the commitment. Documented in `DIRECTION_PLAN.md` section 17.
3. **Fast travel (future, not in the prototype):** unrestricted menu travel must not become the main way of navigating. Physical exploration has value. Eventually **discovery-based** convenient travel to places already discovered,
   consuming appropriate time and restricted where it would undermine exploration; carriages, mounts, ships and magical transport later. The prototype keeps the existing travel menu and simulation.
4. **Save policy:** approved and written into `CLAUDE.md` (conditions and test requirements are there).
5. **Renderer:** Canvas 2D behind `WorldRenderer`; PixiJS the first fallback only if limitations emerge; no other library unless a need is demonstrated. The benchmark shows adequacy for the tested scene, not superiority over Phaser or Pixi.
   The renderer keeps only presentation state (animation, interpolation); it never decides position, outcomes, NPC state or time.
6. **System name:** `spatial`.
7. **Branch:** a separate feature branch from the stable working branch; not merged until the owner has reviewed and tested it.
8. **Real-device testing:** the prototype must be testable on the owner's iPhone, with instructions (touch, controls, performance, layout, readability, interactions, transitions, dialogue, save/load).
9. **Viewport:** portrait first; a logical 320x240 is acceptable for the prototype but **not hard-coded**: rendering resolution, camera size, input coordinates and the surrounding React layout stay decoupled so other sizes,
   landscape and desktop work later with crisp pixels. The explorable world and the management screens need not share a layout.
10. **Map authoring:** validated ASCII grids and templates for the prototype. Before large-scale world production the owner wants to evaluate more efficient visual tools, including a Tiled importer. Templates are a foundation; important
    locations keep distinctive layouts, looks, characters and purposes.
11. **Prototype scope:** authorised exactly as in `CLAUDE.md` ("Prototype scope (strict)"). Deliverables on completion: architectural summary, test and build results, limitations, performance measurements with conditions, phone
    instructions, known issues and unresolved decisions, and recommendations for the vertical slice.
