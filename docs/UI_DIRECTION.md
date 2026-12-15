# UI direction: from "menu simulator with a map" to a traditional fantasy RPG

Status: **approved by the owner with changes** (sequence now: 1 shell and controls, 2 Start menu, 3 contextual interfaces, 4 Bag, 5 Character and equipment, 6 activity log, 7 polish; one navigation model for all places; Start menu stays compact with a Records section; equipment previews must be proven non-mutating and equal to the confirmed result). **Step 1 is implemented and awaiting phone review**; later steps are not started. It lives on `claude/spatial-prototype` (never merged to stable
until the owner says so). Source: the owner's mobile review of the prototype. Scope guard: no new gameplay systems, no world expansion, no
final art, no clock rewrite, no merge, no vertical slice.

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
