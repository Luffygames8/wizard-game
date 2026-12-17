# UI direction: from "menu simulator with a map" to a traditional fantasy RPG

Status: **approved by the owner with changes** (sequence now: 1 shell and controls, 2 Start menu, 3 contextual interfaces, 4 Bag, 5 Character and equipment, 6 activity log, 7 polish; one navigation model for all places; Start menu stays compact with a Records section; equipment previews must be proven non-mutating and equal to the confirmed result). **Step 1 is implemented and awaiting phone review**; later steps are not started. It lives on `claude/spatial-prototype` (never merged to stable
until the owner says so). Source: the owner's mobile review of the prototype. Scope guard: no new gameplay systems, no world expansion, no
final art, no clock rewrite, no merge, no vertical slice.

> **Superseded in part by section 13** (the owner's concept images and second brief): the general Actions menu is removed from the finished game, the Start menu has seven fixed entries, the Character screen is a dossier with equipment slots, and the sequence below is revised there. Where sections 1-12 disagree with section 13, section 13 wins.

## 0. Principles (from the owner's brief)
1. The world fills the screen. Everything else is summoned, then dismissed.
2. Controls float over the world and are configurable.
3. One **Start menu** with sub-pages replaces tabs. Opening or closing it costs **no game time** and never moves the hero.
4. Interactions open **focused, in-world interfaces** (merchant, dialogue, bed) rather than generic action cards.
5. The player-facing log records meaningful outcomes only.
6. `RunState` stays the only authority. UI preferences are device settings, never game state. Equipment, items, attributes use the existing actions and calculations; there is no UI-only state.

## 1. Evaluation of the current UI (what exists, what to do with it)

| Piece | Where | Verdict |
|---|---|---|
| Canvas renderer, camera, integer scale, tint, follower, `MoveDriver`, input handling | `ui/world/{canvasRenderer,viewport,tint,follower,driver}.ts` | **Keep.** Already presentation-only and tested. The viewport is already config-driven, so full-screen only needs the stage to stop reserving space for HUD/controls. |
| `WorldScreen` HUD (place, clock, hint), log strip, A/Wait/D-pad area | `WorldScreen.tsx`, `Controls.tsx`, `game.css` | **Replace.** HUD becomes transient toasts; controls become a floating overlay; Wait button removed. |
| `Play.tsx` shell: status header, bars, meters, tab bar, Actions/Map/Log panels | `ui/game/Play.tsx` | **Split.** Keep as the shell for *non-spatial* places (dungeon delve, unmapped locations) until those are also spatial; the Explore path becomes a new `GameShell` with no chrome. Its Actions panel survives as a Start-menu sub-page ("Actions") during transition, then is dismantled as contextual interactions replace it. |
| `Picker`, `EventModal`, `Sheet` | `ui/game/` | **Adapt.** Reskin as RPG panels (shared `RpgPanel` frame); logic unchanged. EventModal stays the dialogue engine; add a dialogue-box presentation (bottom text box, name plate, choices list). |
| `CharSheet` (14 tabs: Self, Skills, Magic, Martial, Alchemy, Gear, Items, Journals, Marks, Business, Beasts, People, Orders, Standing) | `ui/game/CharSheet.tsx` | **Reuse the data code, redo the navigation.** Tab bodies become separate Start-menu sub-pages grouped under a few top-level entries (see section 3). |
| Interact/Talk/Facility/Travel/Wait panels | `ui/world/Panels.tsx` | **Adapt.** Become the contextual interfaces (section 5). |
| Toasts | `ui/game/App.tsx` (`useToast`) and `Play.tsx` | **Rework.** Currently every `doAction` result raises a toast (including "an hour passes"). Move to a meaningful-event feed (section 7). |
| Inventory | `core/items.ts` (`ItemView`, `allItems`, per-system `ItemHolder`s) | **Reuse as the bag's data source.** `ItemView` already carries category, qty, quality, condition, value, rarity, unique, equipped, uses, provenance. No new inventory state. |
| Equipment | `systems/smithing` (`smith_equip` / `smith_unequip`, `st(s).equipped`) | **Reuse.** Equip/unequip go through those actions; previews call existing stat calculators (section 6). |
| Log | `RunState.log` (`LogEntry {turn,text,tone}`), ~208 `log()` calls in ~50 files | **Needs a design decision** (section 7, touches saved state). |

## 2. Architecture (layers)

```
GameShell (full screen, no chrome)
 ├─ WorldStage        canvas (existing renderer)             presentation only
 ├─ OverlayControls   D-pad, A, B, Start (floating)          reads UiSettings
 ├─ Transients        place-name banner, interaction prompt, meaningful-event toasts
 ├─ InteractionHost   one focused panel at a time (dialogue, merchant, bed, gate, sign...)
 └─ StartMenu         page stack: top level -> sub-pages; Resume/B close; pauses the world
UiSettings            device-local (localStorage), versioned, never in RunState or saves
```
- **Pause model.** A single `uiMode` (`explore | interaction | menu | event`) decides who owns input. Menu and interaction modes never call `doAction` merely by opening; time advances only when the player confirms an action that has a cost. A test asserts that open/close/navigate leaves `totalMinutes` and the spatial position unchanged.
- **Input routing.** `MoveDriver` already blocks while a panel is open; this becomes `uiMode !== 'explore'`. B = back/close one level. Keyboard: arrows/WASD move, Enter/Space/E = A, Esc/Backspace/X = B, Tab/M = Start (existing keys kept).
- **Overlay controls.** A `ControlsLayout` object (`{scale, opacity, anchor: 'right'|'left', visible: {dpad,a,b,start}, tapToMove}`) drives rendering, so size, position, left-handed layout, visibility and tap-to-move are settings rather than code changes. Only **opacity** gets a settings control in the first pass (as requested); the rest are in the type with defaults, ready for later. Controls sit in safe-area insets and use pointer events with `touch-action: none`; hit areas stay at least 44 px even when the art is smaller.
- **Full-screen viewport.** The stage fills `100dvh x 100vw` minus safe areas. The logical viewport (tiles visible) is chosen from the screen's aspect and size so the integer scale stays crisp: pick the largest integer `k` that yields at least a minimum tile window (e.g. 14x10 tiles at 16 px) and let extra screen show more world rather than a larger scale. Never stretch a bitmap. Maps smaller than the window are letterboxed on a neutral colour.
- **Location banner.** On entering a map or settlement: a 2 s fade-in name plate, then gone. **Interaction prompt:** a small bubble near the target, shown only while something is actionable ("A: Talk"), replacing the permanent hint line.
- **Where time is shown.** Only in the Start menu header and in menus that have a time cost. Day/night remains the tint.

## 3. Start menu (page stack)
Top level, in order: **Resume, Character, Bag, Abilities, Companions, Journal, World Map, Activity Log, Chronicle, Save, Settings** (an "Actions" page exists only during transition, for anything not yet reachable in-world).
Sub-pages reuse existing tab bodies:

| Start entry | Existing content reused |
|---|---|
| Character | Self, Gear (restructured, section 6), Standing, Marks (conditions) |
| Bag | Items (rebuilt as pockets, section 5) |
| Abilities | Skills, Magic, Martial, Alchemy (disciplines and spells) |
| Companions | Beasts, People (bonded/allied) |
| Journal | Journals (quests, investigations, objectives); Orders, Business as sub-sections |
| World Map | existing `MapPanel` (travel stays the existing `travel` action) |
| Activity Log | filtered activity feed (section 7) |
| Chronicle | achievements/accomplishments; expands with the accomplishment redesign |
| Save / Settings | existing autosave and download/restore; control opacity, text size, tap-to-move |

Education, professions and relationships get a sub-page under Character or Journal, not new top-level entries.

## 4. Visual direction
A shared `RpgPanel` frame (pixel border, parchment/dark-ink palette), one pixel-friendly font stack with a bundled-free fallback, compact list rows, 44 px touch targets, focus ring for keyboard, a hand-style cursor for lists. Procedural/CSS only: **no art assets are made** until the owner authorises art; item "icons" are placeholder glyphs by category until then. Replace the website look (cards, tags, segmented tabs) throughout the new shell.

## 5. Contextual interactions (replaces "open the Actions menu")
`interact()` already returns talk / facility / sign / gate. Presentation changes, rules do not:
- **NPC**: dialogue box via existing `spatial_talk` + events; sub-options (gift etc.) listed as "Talk / Give / Trade / Ask" using the same action eligibility. Long engagements (Spend time with, apprenticeship) are not offered inline (fixed this week) and move to the NPC's relationship screen when the relevant redesign lands.
- **Market stall**: a merchant screen: Buy / Sell tabs over the existing `merchant_buy` / `sell_to_merchant` options, gold shown here only.
- **Bed / innkeeper**: rest options from `rest`. **Known issue below.**
- **Teachers, libraries, training grounds**: facilities in the same mechanism; each facility's action list is already data (`facility` content).
All gameplay eligibility and results stay in the engine; the panel only chooses how to present a menu entry.

## 6. Bag and character
**Bag.** Pockets: Equipment, Consumables, Materials, Tomes and scrolls, Miscellaneous, Key items. Pocket assignment is a pure mapping from `ItemView.category`/`uses` (data table in the UI layer; unknown categories fall to Miscellaneous so nothing is ever hidden). Stackables merge by (`holder`,`id`,`quality`); anything `unique`, with `condition`, or with provenance stays individual. **No capacity limit.** The detail pane shows name, glyph, rarity, quantity, description, effects, requirements, value and the actions allowed by `uses` and existing `canXxx` rules (use, equip, read/study, discard via the existing donate/remove paths, sell where a market exists). Large inventories: pocket tabs, sort, and a filter field; list virtualisation only if profiling shows a need.

**Character and equipment.** A dedicated page with sprite placeholder, name/age/race/calling, resources, attributes, slot grid from the existing equipment slots, active conditions. Selecting a slot lists compatible bag items; the preview shows base / equipment / other modifiers / final with up, down, unchanged markers. **Preview must call the same stat calculator the game uses** on a *cloned* state (structured clone of the run, apply `smith_equip`, diff derived stats, discard), so numbers cannot drift from the real result and no UI-side stat state exists. Non-numeric effects, granted abilities, set bonuses and requirement failures come from the same data the engine reads; where the engine does not expose one yet (to be checked in step 6), the preview says "plus special effects" rather than guessing. Confirm performs the existing `smith_equip` / `smith_unequip` action.

## 7. Activity log, notifications, journal, chronicle
**Problem.** Every action result becomes a toast and a log line ("an hour passes", three Waits = three popups). `log(s, text, tone)` has ~208 call sites with no category.

**Decision needed (touches saved state), recommended for the game-architect:** add a categorised *activity record* as private additive state under `s.sys.activity` (`{kind, text, turn}`; kinds: battle, item, trade, training, skill, ability, quest, discovery, craft, relation, world), written through a new `notable(s, kind, text, tone)` helper. That falls under the owner-approved save-policy exception (additive, lazy, existing saves valid), so **no `SAVE_VERSION` bump**, with the four required tests. Existing `log()` stays as the engine log (kept separate, as requested, and still used by the simulator). Then one classification pass over the ~50 files: meaningful `log()` calls gain a `notable` category; routine time-passage messages gain none. Duplicates collapse (same kind+text on the same turn → count). Toasts show only `notable` entries (rate-limited, max one at a time) plus errors the player must see ("You cannot do that"); Wait/rest/travel results that are only time passing show nothing.
Alternative rejected: filtering `LogEntry.text` by regex in the UI (fragile) or adding a field to `LogEntry` (changes core saved shape, would need a version bump).
**Journal** (quests, objectives, investigations) and **Chronicle** (lifetime accomplishments) are separate pages over existing data (journals, achievements). Chronicle's real content waits for the accomplishment redesign.

## 8. Implementation sequence (each step is reviewable on the phone)
1. **Shell and controls.** `GameShell`, full-screen stage with the adaptive viewport, floating D-pad/A/B/Start, `UiSettings` (opacity), keyboard map, location banner and interaction prompt; remove header, tabs, log strip, Wait button from the Explore path. Tests: layout maths, settings round-trip, input routing. *(world-ui-developer; main session reviews.)*
2. **Start menu skeleton.** Page stack, Resume/B/Esc, pause model, time-and-position-unchanged test; wire existing panels in as interim sub-pages (Actions, Map, Log, old character sheet) so nothing is unreachable.
3. **Contextual interfaces.** Dialogue box, merchant screen, bed/inn screen, sign/gate in RPG panels. Wait moves to a contextual or menu action.
4. **Activity-log redesign.** Architect consult, then `notable()` + classification + toast filter + Activity Log page. Tests for the four state-exception cases and for "three Waits = no popups".
5. **Bag.** Pockets, stacks, detail pane, actions.
6. **Character and equipment.** Slot grid, compatible-item browser, clone-and-diff preview.
7. **Remaining sub-pages and polish.** Abilities, Companions, Journal, Chronicle shells; typography and panel art pass (procedural); performance pass (60 fps check as before); republish.
After each: `tsc`, full vitest, smoke script (updated for the new shell), republish, owner review before the next step.

## 9. Delegation and review
Steps 1-3, 5, 7 are UI-heavy, self-contained and file-disjoint: `world-ui-developer` with a written brief, one step at a time. Step 4 and the preview design in step 6 touch core contracts: `game-architect` first, main session implements shared files, `code-auditor` reviews step 4 (saved-state and every `log()` site). Main session reviews every diff and runs the checks; agent claims are not evidence.

## 10. Out of scope (recorded so it is not lost)
- **Inn rest costs a whole 22.5-day planning block** (`rest`, `slots: 1`). Inherited from the abstract calendar; wrong for ordinary accommodation. Not fixed here. **Future calendar and action-duration redesign:** `rest` (and other `slots >= 1` actions offered in a spatial setting) need real durations (a night's sleep, a few hours' nap), consistent with the owner's "one continuous calendar". Until then the prototype keeps the inherited behaviour, and the bed screen should state the cost plainly.
- Fast travel, interactive combat, education/profession screens beyond a page shell, the accomplishment system itself, final art, new maps.

## 11. Open questions for the owner
1. Approve the **`s.sys.activity` + `notable()`** approach for the log (no save bump)? It needs a ~50-file classification pass.
2. Should non-spatial places (unmapped locations, dungeon delves) keep the current `Play` shell for now, or should everything go through the new shell with the Start menu's Actions page as the fallback? (Recommended: the latter, so there is one navigation model.)
3. Order: is the sequence above right, or should Bag/Character come before the log work?


## 12. Step 1 as built (full-screen shell and overlay controls)
- `Play.tsx` is the shell for every place. A mapped place is a full-screen world and nothing else (no header, gold, clock, tabs, log, hint text, Wait button). An unmapped place or a dungeon delve shows the existing Actions page full screen ("transitional"); both reach the same **interim** flat Start menu (Resume, Character, Actions, World map, Wait here, Log, Settings, Save, Give up). Step 2 replaces that menu with the real page stack. Opening or browsing it never advances time or moves the hero (tested in the smoke script).
- **Viewport:** `fitViewport` fills the window: the largest integer scale that still shows at least 11 tiles across the shorter side, camera sized to the window (extra screen shows more world, nothing is stretched). `?view=WxH` still forces a fixed camera for experiments. Tunable in `world/config.ts` (`minTilesShort`).
- **Overlay controls** (`world/Controls.tsx`): D-pad bottom-left, A and B bottom-right, Start top-right, no panel behind them. Preferences live in `ui/settings.ts` (device-local, versioned, sanitised, never in RunState): opacity (adjustable in Settings, persists; floor 15 % so it can never vanish) plus size, left-handed side, per-control visibility and tap-to-move already in the type and applied by CSS variables, with no settings page for them yet. Keyboard: arrows/WASD move, Enter/Space A, Esc/Backspace/X B, Esc (nothing open) or M Start.
- **Transient text only:** a place-name banner on arrival (fades in about 2.6 s) and a small prompt ("A: talk to Odo") while something is actionable. Routine toasts for waiting, talking and the season turn are removed; the proper activity log is Step 6.
- **Still old-looking on purpose (later steps):** talk/facility/gate panels and event cards (Step 3), the Character sheet (Step 5), Actions/Map/Log pages and the Start menu itself (Step 2).


## 13. Direction after the concept images (approved visual language, revised scope)
Reference images (owner): Start menu over the world, Bag (pockets + list + detail), Character dossier, equipment selection with a live stat preview. They are references, not pixel specs; they are adapted to Arcane Life's real systems and a portrait phone.

### 13.1 Visual language (built in Step 2: `src/ui/rpg/`)
Dark forest-green headers (dithered), warm parchment panels, stepped antique-gold double borders made from CSS only (no image files), serif type, 44 px+ touch targets, a red triangle selection cursor, placeholder pixel icons drawn from 12x12 bitmaps (`pixicons.ts`; real art replaces the bitmaps later without touching any screen). Components: `Panel`, `SectionHead`, `MenuList` + `useListInput`, `RpgButton`, `Gold`, `PageFrame` (full-screen page with its own Back, no permanent nav bar), `ConfirmBox`, `PixIcon`. Inside `.rpg` the colour tokens are re-pointed at the parchment palette so legacy content inherits the theme. Input: one pad router (`input.ts`): the on-screen D-pad/A/B/Start and the keyboard drive whichever menu or page is open (up/down cursor or scroll, A choose, B back), and the hero otherwise.

### 13.2 The general Actions menu is removed from the finished RPG
Activities start from the world, never from a list: study at libraries/teachers/books; training at facilities and mentors; crafting at forges, workshops, laboratories; buying and selling at merchants; resting at beds and inns; assignments from NPCs, guilds, institutions. The engine actions stay authoritative; only how they are reached changes. `facility` content already maps a place to the actions it offers, so each new interaction is a content entry plus a presentation, not a rewrite. Until every place is mapped, the old Actions page survives **only** as a temporary compatibility screen for unmapped places and dungeon delves (kept as is, not redesigned). **It is not reachable from a mapped place** (done in Step 2).

**Consequence to decide (open question 1):** with Wait and Actions gone, walking costs no time and the only things that move the clock in Millbrook are the inn's rest (a whole 22.5-day block, known issue) and facility actions. NPC schedules, day and night can therefore no longer be exercised on foot. Recommendation: Step 3 adds contextual, in-world ways to let time pass that fit the setting (sitting on a bench, sleeping at a bed, a notice board to wait for an event), each a facility mapped to the existing `spatial_wait`/`rest` actions, with the real fix awaiting the calendar and action-duration redesign.

### 13.3 Component disposition
| Keep | Adapt | Replace | Remove |
|---|---|---|---|
| `world/*` renderer, camera, driver, follower, tint; `settings.ts`; `Bar`; engine glue (`engine.ts`); `EventModal` logic; `Picker` logic; spatial system | `EventModal` and `Picker` (retheme, dialogue-box layout, Step 3); `InteractPanel`/`TravelPanel` (Step 3); `CharSheet` tab bodies (mined for the dossier, Step 5) | Start menu and its pages (done); `CharSheet` modal (Step 5); Bag lists (Step 4); `LogPanel` (Records, Step 6); `MapPanel` (done: Map page) | the in-world Actions page, Wait, the interim flat menu (done); the transitional Actions page once every place is mapped |

### 13.4 Start menu and pages (Step 2, built)
Compact panel over the world with Character, Bag, Map, Journal, Records, Save, Settings. B or Start closes it. Each entry is a full-screen themed page with its own Back; Back returns to the menu. Nothing in it is a gameplay action. Opening, browsing and closing advance no time and move nothing (smoke-tested for every page). **Map**: where you are, the roads out with real costs, known places; in a mapped settlement there are no travel buttons (walking to the road is the travel, so this is not fast travel, which is unauthorised); in an unmapped place it offers the roads for compatibility. **Journal**: what the hero knows (reuses the existing journal content). **Records**: placeholder showing the engine log until Step 6, plus a Chronicle stub. **Save**: summary, last-saved time, confirmation before replacing, save-and-leave, give up with confirmation. **Settings**: control opacity, room for more. **Character and Bag are thin placeholders** (portrait/summary and a pointer to the old sheet) until Steps 5 and 4.

### 13.5 Character dossier (Step 5)
Portrait (placeholder art, layout fixed), name plate, age/race/calling, the character sprite with the real equipment slots around it (from the smithing equipment architecture: only the slots the engine has, not the concept image's), resources (real ones), attributes in columns Base / Equipment / Other / Effective, talents with levels, affinities, qualifications and ranks, affiliations, conditions. No generic level or XP bar unless the engine has one (it has a character level and XP in `core/character`; whether to show it is a decision for Step 5, not assumed). Overflow goes to scrolling and compact internal sections, not new top-level pages. Portrait and sprite are separate slots so appearance, race and equipment can drive them later; neither needs a generator now.

### 13.6 Equipment selection and the live preview (Step 5)
Tap a slot: it highlights, and a selection panel opens inside the Character screen listing compatible items from the bag (icon, name, rarity, key bonuses, passive effects or granted abilities, equipped marker, requirement or the reason it cannot be equipped), scrollable, with Equip / Unequip / Cancel. **Mobile layout:** the attribute panel stays visible above and the list takes the lower part (about 45 percent), with the slot row collapsed to the selected slot, so the projected change (for example `29 -> 33 (+4)`, green up, red down, neutral unchanged) is readable next to the list; the preview is the net difference against the currently equipped item, and also shows maximum resources, combat statistics, resistances, granted abilities, passive effects and set bonuses where the engine exposes them (otherwise it says so rather than guessing). No permanent comparison section.

**Preview architecture and proof.** The preview runs the real equip action on a structured clone of `RunState` and diffs the derived statistics; the clone is thrown away. Required tests: (1) the live state is byte-identical (JSON) before and after previewing any candidate, including random state, clock, log, flags, uniques, achievements and `s.sys.activity` once it exists; (2) previewing consumes no random numbers and writes no activity record (the clone's RNG is the clone's own); (3) for every equippable item in a set of fixtures, confirming the real equip yields exactly the effective attributes and resources the preview showed; (4) a preview of an invalid item reports the engine's own refusal reason. If any engine path has a side effect outside `RunState` (module-level caches, the unique registry), the architect must confirm the clone cannot leak into it before Step 5 starts; this is the "demonstrably safe" condition.

### 13.7 Bag (Step 4)
Pockets: All, Equipment, Consumables, Materials, Tomes and books, Key items, Miscellaneous, mapped from `ItemView.category/uses` (unknown categories fall to Miscellaneous, nothing hidden). Rows with icon, name, quantity, rarity; stackables merge, unique and individually-propertied items do not; no capacity limit. The detail pane shows description, effects, value, requirements, and only the actions the engine supports for that item (via `uses` and the existing eligibility checks); the concept's Give and Move are not offered unless an engine action exists. Same inventory and equipment source as the Character screen.

### 13.8 Revised sequence
1. **Done:** full-screen shell and overlay controls.
2. **Done (this milestone):** design system, input router, compact Start menu, Map/Journal/Records/Save/Settings pages, Actions and Wait removed from mapped places.
3. Contextual interfaces: dialogue box, merchant, bed/inn, plus the in-world time-passing answer to open question 1.
4. Bag.
5. Character dossier and equipment selection with the verified preview (architect consult first for the clone-safety proof).
6. Records and the activity log (`s.sys.activity`, architect then auditor).
7. Remaining pages and polish.
Each step ends with a phone build and the owner's review before the next.

### 13.9 Open questions
1. How should time pass in the explorable world once Wait is gone (see 13.2)? Recommended answer above.
2. Fonts: the serif stack is system fonts (no download). A bundled pixel/fantasy font would match the concepts better; it is a dependency and counts as art-adjacent, so it needs your go-ahead.
3. Placeholder icons are procedural. Authorise art work when you want them replaced.


## 14. Refinements after the Step 2 review
- **Visual polish (done):** Start menu is narrower (about 58 percent of the width, rows 42 px, 24 px icons) so more world shows; diagonal stripes replaced by shared texture tokens in `rpg.css` (`--tex-green`, `--tex-green-dark`, `--tex-parch`: a fine dotted weave on green, soft mottling on parchment). Icons render at whole multiples of their 12 px bitmap so pixels stay even.
- **Fonts (done, authorised):** Pixelify Sans for headings, menus and buttons; Atkinson Hyperlegible for body, dialogue and statistics. Both OFL, bundled locally via `@fontsource` (Latin 400/700 only), inlined into the single-file build; see `docs/THIRD_PARTY_NOTICES.md`.
- **Orientation (done for the foundation):** the world refits on rotation without stretching (integer scale recomputed, picture sized to the window); rotating keeps the open menu and its selected row, the hero position and the clock (smoke-tested, including a round trip). The Start menu shrinks for short landscape screens and never outgrows them. **Character and Bag are not yet orientation-aware (they do not exist yet):** the plan is portrait = single column (slots beside the sprite, attributes below, selection list in the lower half), landscape = two columns (portrait, sprite and slots left; attributes, the selection list and the live preview right), chosen with CSS `orientation` and container queries, never by scaling the portrait layout.
- **Performance (done):** the canvas now holds the logical picture (about 200x330 px) and the browser upscales it with nearest-neighbour by an exact whole number, instead of drawing at device resolution (2.3 megapixels per frame); a paused or covered world (menu, page, dialogue) stops animating and idle-redrawing (`setSuspended`), and the idle shimmer timer only runs while water is visible. Result in the throttled benchmark: 60 fps at 1x, 4x and 6x CPU on both phone profiles, 0 percent frames over 33 ms (previously about 39 fps at 4x and 25 fps at 6x). Canvas 2D stays.
- **Map direction (recorded, not built):** the finished Map page is an illustrated fantasy world map: settlements, roads, terrain features, regional identity, discovered versus unknown places, the player's marker, and tapping a place opens what the directory shows today. The text directory is the temporary stand-in. It will need map art and a data layer (coordinates for places) and is scheduled with the art work.
- **Character screen (recorded):** follow the supplied references, not stacked panels: portrait, sprite, equipment slots, resources and attributes together in one compact block, with extra information in scrolling sections or compact internal tabs; equipment selection shows a visual item list with the live stat preview (section 13.6).
- **Art (not started, on purpose):** a small representative Millbrook set (tiles, buildings, hero and NPC sprites, menu and item icons, decorative UI elements) is wanted. It waits for your generated references, and one decision shapes everything: **the source tile size** (the prototype uses 16 px tiles; detailed references such as the concept images suggest 32 px or larger). Choosing it first avoids redrawing everything.
- **Calendar:** see `docs/CALENDAR_EVALUATION.md` for the architect's evaluation and the recommended order (Phase A before Step 3, Phases B to D before the activity interfaces they affect).


## 15. Step 3 as built (contextual interfaces) and calendar Phase A
- **Phase A (authorised):** `Duration`/`durationMinutes`/`minutesUntilHour` in `core/clock.ts`; a `sleep` action at beds (evening to 06:00, at least six hours, a modest room fee with a free floor alternative); benches wait and do not heal; the inn bed no longer offers the 22.5-day rest in mapped places. Values and limits: `docs/SLEEP_AND_RECOVERY.md`. No saved state; simulator untouched (the action is hidden from bots and the menu).
- **Contextual panels (`world/Panels.tsx`, `rpg/components.tsx`):** one cursor-list pattern (`ChoiceRows`: touch, D-pad/keys, A chooses, B closes, disabled rows show the engine's reason) inside a bottom `BottomPanel` that leaves the world visible above it. A person: Talk first, then brief engine options such as a gift. A bed: when you would wake and why not if it is too early. A bench: wait only. The market: Buy and Sell tabs built from the trade system's stock, prices and offers (left/right switch tabs; the panel stays open for several deals; each deal is the engine's own half-hour action). Signs and gates use the same panels. Eligibility, cost and time always come from the engine.
- **Dialogue box:** ordinary events (`s.pending`) render as a dialogue: name plate with the speaker, the text, then cursor choices with odds and costs, then the result and Continue. Dungeon rooms and the delve report keep the old card until their own step.
- **Option pickers** (the transitional compatibility page) now use the same panel.
- **Calendar and art follow-ups:** Phases B to D remain a separate authorisation. Art: `docs/ART_STANDARDS.md` (32 px evaluation; nothing produced).


## 16. Step 4 as built: the Bag
- **Reuse of the one authority:** the Bag lists `allItems(s)` (every holder's `ItemView`) and performs only the engine's own actions; it keeps no inventory state. `src/ui/rpg/items/catalog.ts` holds the pure pieces (pockets, icons, rarity, sorting, description and facts from `itemDetail`, the item's engine actions through `actionView`), `ItemSlot.tsx` the visual slot, and `BagPage.tsx` the screen; the slot, the pocket mapping and `ItemDetail` are what the Character screen reuses.
- **Pockets:** All, Equipment, Consumables, Materials, Tomes and books, Key items, Miscellaneous, mapped from `ItemView.category` (unknown categories fall to Miscellaneous, nothing hidden). No capacity limit.
- **Stacks and identity:** holders already stack identical goods (one row with a quantity); gear pieces and one-of-a-kind items stay individual rows. Rarity shows as a coloured rim and a word; the one-of-a-kind rarity keeps its history in the detail facts. Equipped gear carries an `E` mark.
- **Detail and actions:** name, icon, rarity, quantity, description, effects (for consumables), the engine's own facts (condition, power, grade, abilities, type, requirements, set, history), value, then only actions the engine supports for that item: **Use** (`use_item`), **Drink** (`alchemy_drink`), **Read** (`study_tome`, which states its length in days and asks first). A refused action shows the engine's reason. There is no Give, Move or Discard because no such engine action exists for the Bag. **Equipping is deliberately absent**: it belongs to the Character screen, where the verified preview is required.
- **Navigation:** touch (tap a pocket or an item, buttons for actions), D-pad/keys (up and down item, left and right pocket, A actions, B back), Back button; the selected pocket and item survive rotation. Portrait: a pocket icon strip, the list, the detail below. Landscape: pockets with names, list and detail side by side.
- **Events:** an event whose every choice is disabled now offers "Leave it for now" (`declineEvent`: no effects, no RNG, counted as seen so it does not return at once), and the regression is covered by content scans over all events. Dungeon room choices still use the old card.


## 17. Step 5 as built: the Character dossier and equipment selection
- **Composition (portrait):** one framed block with the portrait and name plate on the left and the sprite standing between the engine's nine equipment slots (head, body, hands, feet / main hand, off-hand, cloak, accessory, accessory) on the right; under it the resource bars and an attribute table (Base, Gear, Other, Total); under that six compact internal tabs (Gifts, Abilities, Learning, Standing, Conditions, More). Nothing else is a Start-menu entry. **Landscape:** identity, equipment (or the selection list) and statistics side by side, the statistics column scrolling on its own.
- **Equipment selection:** tap a slot (or move with the pad and press A). The slots collapse to a one-row strip (portrait) with the chosen one highlighted, the statistics stay in view, and a list of compatible gear from the Bag opens below: icon with grade rim, name, grade, set, attack or defence, abilities, effects, requirement, worn marker, the engine's own reason when it cannot be equipped, and a Take off row for the current piece. Highlighting a row previews its net effect in the same figures: `Intellect 29 → 33 ▲+4`, `Agility 16 → 14 ▼-2`, `Max mana 100 → 115 ▲+15` (arrows and signs as well as colour), plus combat figures, abilities, passive effects, set bonuses, displaced pieces and the 15-minute cost. Equip confirms through `smith_equip` / `smith_unequip`; Cancel (or B) changes nothing. The chosen slot, the highlighted row and the tab survive rotation.
- **Preview architecture:** `docs/EQUIPMENT_PREVIEW.md` (real action on a copy, architect-reviewed, audited, 12 tests including a differential test over every candidate in every slot).
- **What each tab reads (engine data only):** Gifts: known talents and their levels, affinities, innate traits, upbringing, family, gift, flaw, birthplace. Abilities: discipline ranks, schools and spells, martial level and techniques. Learning: academy enrolment and credits, qualifications, schooling record, books read. Standing: guild and rank, station, titles, feats, reputation meters, paths and advanced classes. Conditions: injuries, toxicity, corruption, lasting modifiers from race, background, gift and flaw. More: the existing detailed views for beasts, people, business, alchemy, martial and orders. The old Character sheet modal is no longer reachable.
- **Bag, second pass (owner feedback):** a slot grid is now the default with the list as a toggle (saved on the device); empty slots sit behind the items to give the bag its shape (no capacity limit); the open pocket is a raised green tab with a glow and a banner; the detail pane is only as tall as its content, shows three facts with a "More details" toggle, a rarity-coloured edge, a quantity badge, an Equipped tag and the value, and is absent when nothing is selected. Detailed pixel icons will replace the placeholder bitmaps when art arrives. **Development test kit:** the title screen's "Prototype with test kit" button gives a representative bag (gear for every slot at several grades, consumables, potions, materials, ingredients, gems, tomes, key items, one-of-a-kind items); normal starts are untouched (`src/dev/testKit.ts`).
- **Known limits:** portrait and sprite are placeholders sized for 32x48 sprites and a roughly 192-256 px portrait; the Character page does not yet show a character level or XP because the owner asked for real engine statistics only (the engine does have `level` and `xp`; whether to show them is a decision); the second accessory slot behaves as the engine does (see the preview doc).


## 18. Visual target update (owner, after Step 5)
The master reference (`docs/reference/arcane_life_master_style.jpg`) confirms the interface identity: forest-green panels with antique-gold decorative borders and corners, parchment content, a compact left-hand menu with icons, inventory slots with quantities, an illustrated portrait beside the dialogue box with a name plate, and detailed 32x32 item icons. The established Start menu, Bag, Character, dialogue and selection panels already follow this composition; real artwork (9-slice frames, panel textures, icons, portraits) will replace the CSS-only borders and placeholder bitmaps through the pipeline in `docs/ART_DIRECTION.md`, without changing the components. Reminders: the reference shows things the game must not copy as mechanics (party panels, HP/SP pairs, levels, "12/20" capacity, named characters). The dialogue box should gain an optional portrait slot for important recurring characters when portraits exist.
Owner decisions recorded in `docs/TECH_BACKLOG.md`: equipment changes should cost no time, children should not be blanket-barred, slots must be directly addressable, equipment accomplishments are redesigned with the accomplishment system, the level and XP system stays but off-screen, and event declines distinguish optional, mandatory and consequential events. Step 6 (Activity Log) follows the owner's phone review of Step 5.


## 19. Step 6 as built: Records and the Activity Log
Start > Records has two tabs: Activity (compact dated rows with category icons and filter chips) and Chronicle (placeholder). Notifications are one consolidated toast per decision for milestones only. Details, rules, retention and limits: `docs/ACTIVITY_LOG.md`.


## 20. Step 7 as built: Settings, Save and Load, Journal, Map, Dialogue, consistency
Sequence and scope: `docs/STEP7_ASSESSMENT.md` (approved). Everything below is interface only: no save-format change (SAVE_VERSION stays 12), no gameplay change, no artwork.

**Settings** (`pages.tsx`, `ui/settings.ts`). Device-local (`arcane.ui.v1`, never in a save): control opacity, control size, right/left-handed layout, tap-to-move, D-pad / A / B visibility, text size (Normal 100%, Large 115%, Larger 130%, applied with CSS `zoom` to menu pages and sheets; the world picture scales by itself). A live preview shows the real on-screen controls. There is no audio row because there is no audio. **Lock-out protection:** Start is always shown; the D-pad and A cannot both be hidden while tap-to-move is off (`guardControls` is applied on every load and every change, and a locked switch explains itself); "Restore default controls" resets controls only.

**Save and Load** (`ui/game/saves.ts`, `SavesPanel.tsx`, `engine.ts`). Lists the four existing slots (Autosave, 1, 2, 3) with name, race and class, age, place and in-game date, all read from the save itself by the normal loader (nothing stored in a new format; reading never rewrites a save). Per slot: Save here (1 to 3, confirms before replacing), Load (confirms), Export, Delete (confirms; the slot of the life being played cannot be deleted). **Autosave isolation:** the life being played has an *active slot*. A new life uses the Autosave; loading a slot makes that slot the active one, so playing it never overwrites a different life; a manual save to another slot is a copy and does not change the active slot. Continue loads the most recently written playable slot. A life that ends clears the Autosave but never a manual slot (a checkpoint). "New life" and the prototype ask for a second tap only when the Autosave holds a life that would be replaced. **Export/import:** export shows the stored text (copy, or download as a file); import takes pasted text or a chosen file, validates it with the real loader and migrations and describes the life *before* any slot is touched, refuses empty, malformed, truncated, wrong-format, newer-version, damaged and already-ended input with a readable reason, asks before replacing a used slot, and a failed write leaves existing saves as they were. Damaged slots show as unreadable and can still be exported or deleted. The same panel is on the title screen ("Saved lives").

**Journal** (`rpg/journal/`). Tabs: Pursuits and Knowledge (the existing recipes, patterns, tales and books). Pursuits are gathered by *category providers* (`registerPursuitCategory`): Stories and Legendary quests (from `s.chains`; a chain appears only once started and shows only its current step text, never later steps or the chain summary), Guild contracts (the accepted contract, its own description and deadline), Commissions (orders the player placed), Studies (enrolment year, credits, probation, mentor, leave; graduations and expulsions as done / failed). Status is 'done' or 'failed' only where the engine records it. Nothing is invented and reading creates no state. Research, professional, exploration, personal and investigation pursuits join by registering a provider: the page does not change. Finished entries are folded away.

**Map** (`rpg/map/`). *World:* a schematic route diagram of the **discovered** places and the roads between them. It is explicitly a diagram, not geography: the world data has no coordinates and none are invented; a place's row is the number of known roads from the hero, with walking times from the world data. Selecting a place shows details and never moves the hero (travel stays in "Roads from here" and the contextual gates). Undiscovered places and roads to them never appear. A text list by region remains for accessibility. *Local:* in a mapped place the page shows a plan drawn straight from the tile map (same rows and tile colours), the hero, labelled facilities, doors and road exits. A **true World Map** (geography) needs authored coordinates and is future work: recorded in `docs/TECH_BACKLOG.md`.

**Dialogue** (`rpg/dialogue/DialogueBox.tsx`). One frame for NPC conversations, narrated events, dungeon rooms, the delve report and the "Victory secured" prompt. Differences are data: an optional portrait slot (placeholder with the initial, for important recurring characters only), the relationship as a **tier word** (the numeric value is never shown), a style kind (`dialogue`, `event`, `combat`, `report`, `accomplishment`) and the choice rows each caller supplies. The old `.modal-back` cards are gone.

**Consistency.** Pages without their own pad handling use `padfocus.ts`: up and down move a visible focus ring through every control in reading order, A activates it, left and right adjust a focused slider (or switch tabs on a page with tabs). Confirm boxes are pad-operable (start on the safe Cancel; left/right choose; A confirms; B cancels). Back is B or Escape everywhere; Start always returns. The dead `CharSheet` modal wrapper was removed (its tab bodies remain, reused by Character and Journal). Rotation keeps selections (the pages hold their state; verified for the Map). Title, End and Legacy received only functional fixes (the Saved-lives entry and the safer replace confirmation); Create is untouched.

**Known limits.** Dialogue portraits are placeholders. The World Map is a diagram until coordinates exist. The Local map covers only places that have a tile map (Millbrook and its inn). Pursuit categories beyond the five above have no data to show yet. Pad focus on pages is keyboard-focus based; the on-screen pad is covered by full-screen pages by design.

## 21. Touch interaction: permanent direction (owner, after the Phase 3 phone review) and assessment findings

**Direction (approved; NOT yet implemented, awaiting separate authorisation).**
- Tapping an accessible building entrance makes the character approach and enter automatically. Tapping an accessible shop or market stall approaches and opens the shop. Tapping an NPC approaches and starts the appropriate conversation. Tapping an interactive object approaches and performs the interaction where permitted.
- Interactive targets correspond to **recognisable visible artwork**, not to one invisible interaction tile.
- Collision, pathfinding, access restrictions, existing gameplay requirements and manual controls are preserved.
- Unavailable, locked and unreachable destinations give visual feedback (never a silent no-op).
- Manual movement, or a new destination, cancels any automatic movement or pending interaction.

**What exists today** (`src/systems/spatial/world.ts` `planTap`, `src/ui/world/driver.ts`, `WorldScreen.tsx`): a tap on a tile plans a breadth-first path to it; a tile counts as a *target* only when an NPC stands on it or it is a solid tile carrying a mark (door, facility, sign); the character walks to a free neighbour, faces it and interacts (the panel opens on arrival). Doors and gates are never crossed in transit. The driver cancels on a new tap and on held movement (tested in `world.test.ts`). A tap that cannot be planned returns false and the screen shows nothing.

**Assessment (reproduced, see `docs/VISUAL_REFINEMENT_ASSESSMENT.md` part 4 and `art/manifests/stage4a_touch_assessment.json`).** Of the causes the owner listed: *incorrect hitboxes* (one tile versus multi-tile artwork) and *control overlay interception* (the D-pad's empty cells swallow taps) are confirmed defects; *missing interior destinations* and *unimplemented interactions* are content gaps (only the inn has an interior; wells, crates, scarecrows, the mill and cottages have no interaction); *touch coordinate conversion* and *pathfinding* showed no failures in the tests run; *existing logic limitations* are the one-tile target rule and the silent failure.

**Proposed solution (design only).** (1) **Target regions from artwork:** each interactive prop or building gets a presentation-side region (its visible sprite bounds, or a hand-set rectangle where the sprite is mostly decoration) that names an existing mark, facility or NPC; a tap inside the region resolves to that target, then the existing `planTap` approaches the mark's real interaction tile. Collision stays authoritative and unchanged. (2) **Resolution order** for a tap: control overlay, NPC, target region, plain ground; solid tiles with no target give feedback instead of silence. (3) **Feedback:** a gold ping for an accepted target, a short grey "can't" mark with a one-line reason (closed, locked, no way there) for the unavailable cases, taken from the facility and access state the game already has. (4) **Cancellation:** unchanged (new tap or manual movement cancels), plus an explicit test that an interaction pending at arrival is dropped when the player moves first. (5) **D-pad:** the dead cells stop capturing taps (the container ignores pointer events, only the four buttons take them). (6) **Tests:** one per category above, with real touch on portrait and landscape viewports, and a check that decorative solids stay silent but visibly acknowledged.
