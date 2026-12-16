# Step 7 assessment and proposal: completing the essential interface foundation

Status: **approved and implemented (see `docs/UI_DIRECTION.md` section 20 for what was built); the text below is the original assessment.** Scope guard: no artwork integration, no Millbrook reconstruction, no Sharp or atlas pipeline, no gameplay redesign (calendar, education, progression, accomplishments, Fourth Crown), no world expansion. Placeholder art is not refined; real artwork arrives through the asset pipeline (`docs/ART_DIRECTION.md`).

Legend for each interface: **Exists** (today), **Missing** (functionality), **Engine** (can be completed with the existing engine), **Future** (depends on a gameplay redesign), **Placeholder** (should stay temporary), **Art** (needs the artwork library).

## 1. Map (Start > Map)
- **Exists:** a text page: current place (name, region, kind, description), the roads out with their real costs (informational inside a mapped settlement, buttons in an unmapped place), and known places grouped by region.
- **Missing:** a visual world map; selecting a place to read its details; discovered versus undiscovered; the player's marker; regional identity; a way to see the route graph at a glance.
- **Engine:** per-place detail on selection (region, kind, tier, danger, services, which roads connect and their costs, whether discovered, current position), a clear current-place and neighbour layout, and a **schematic** route diagram laid out automatically from the existing connection graph (deterministic layout, no new data). Content has no map coordinates today.
- **Future:** fast travel (unauthorised), travel redesign with the calendar.
- **Placeholder:** the schematic diagram itself (plain nodes and lines) until the illustrated map exists.
- **Art:** the illustrated fantasy world map (needs map art plus per-place coordinates in content).
- **Proposal:** make the existing information selectable and add the schematic diagram; record the illustrated map and coordinates as the long-term task. (Owner choice: schematic diagram or details only.)

## 2. Journal (Start > Journal)
- **Exists:** what the hero *knows*: alchemy recipes, smithing patterns, recovered spells, tales and history being followed, ancient knowledge, books studied (the old tab's content in a themed frame, one long scroll).
- **Missing:** **objectives**: what the hero is currently pursuing. No sections, no filtering, no "active" view.
- **Engine:** the engine already holds pursuits: event chains and legend chains (`s.chains`, each step has a description and often a location), the active guild contract (and deadline), smithing commissions, the academy enrolment and credits, a mentor, an owned business, folktale steps. A **Pursuits** section can list these with their current step and where to go, and the existing knowledge becomes a **Knowledge** section with internal tabs. All read-only.
- **Future:** a true quest and investigation system (clues, leads, branching objectives, failure states), the Fourth Crown storyline, accomplishment tracking. Not invented here.
- **Placeholder:** wording of chain steps (it is content text as written).
- **Art:** section icons, an illustrated header.

## 3. Save (Start > Save)
- **Exists:** one autosave slot written after every action; the Save page shows the life's summary, the last-saved time, "Save game" (rewrites that same slot, with confirmation), "Save and return to title" and "Give up this life" (confirmed). Title offers Continue. The save format and its migrations are complete.
- **Missing:** the engine already supports slots `auto`, `1`, `2`, `3`, but the interface uses only `auto`: no manual slots, no list of saves with their summaries, no load, no delete. **No backup or restore** of a save (important because browser storage on a phone can be cleared, and some viewers block storage entirely).
- **Engine:** a slot list (Autosave plus three manual slots with name, age, place, date and saved time), save to a slot (confirm before overwriting), load from a slot (confirm: it replaces the current run), delete (confirm), Continue picking any slot from the title, and **export and import as text** (copy and paste the save, validated through the existing `deserialize`) as a viewer-safe backup; file download where the browser allows it.
- **Future:** cloud save, save-on-quit policies, an ironman option.
- **Placeholder:** none beyond the visual frame.
- **Art:** slot thumbnails (a small screenshot of the world) could come later; not needed.

## 4. Settings (Start > Settings)
- **Exists:** one setting: control opacity (saved on the device). The settings structure and CSS already support control size, left-handed layout, per-button visibility and tap-to-move, but no screen exposes them.
- **Missing:** control size; left-handed layout; tap-to-move on or off; which buttons show; text size; reduced-motion override (the game honours the system setting but offers no switch); reset to defaults; a live preview of the controls; audio and display rows.
- **Engine:** everything except audio (all device-local through the existing `UiSettings`, sanitised, never part of a save).
- **Future:** audio (the game has no sound system), language, accessibility options beyond text size and motion, key bindings.
- **Placeholder:** an Audio section stating it is not available yet.
- **Art:** none.

## 5. Dialogue (events as conversations)
- **Exists:** the dialogue box for ordinary events (name plate with speaker and role, event title, text, cursor choices with odds and costs, result and Continue), the Talk panel for facing a person, the "leave it for now" exit for events with no available choice.
- **Missing:** a **portrait slot** beside the text for important recurring characters (placeholder until portraits exist); a relationship indicator (the bond tier, not just a number); multi-paragraph pacing for long text; the **dungeon room cards and the delve report** still use the old card, as do the victory-choice modal and a few legacy confirmations; consistent narrator styling for events with no speaker.
- **Engine:** the portrait slot with a placeholder frame, bond tier wording from the engine's tiers, a narrator style, migrating room cards, the delve report and the victory modal to the same dialogue component, paragraph handling.
- **Future:** event decline semantics (optional, mandatory, consequential; `docs/TECH_BACKLOG.md` item 7), narrative redesign.
- **Placeholder:** portraits (a framed silhouette), choice wording.
- **Art:** character portraits and name-plate frames.

## 6. Navigation and consistency across the finished interfaces
- **Consistent today:** one Start menu; every page is a full-screen `PageFrame` with its own Back and B; in-world panels share one cursor list (touch, pad, keyboard); confirmations use `ConfirmBox`; orientation changes keep state.
- **Inconsistent or incomplete:** the Back button wording ("Back" on pages, "Resume" or "Close" in older places); some panels close on B and others need a button; Escape handling differs between legacy modals and rpg pages; the pad cannot reach the Records filter chips, the Map page, the Journal sections or Settings controls (touch only); focus order and screen-reader labels vary; page titles and icons are not uniform.
- **Engine:** a navigation pass (one back rule, pad access to every control on every page, labelled landmarks), plus the new pages above built from the same components.
- **Placeholder / Future:** none.

## 7. Remaining temporary or legacy interface components
| Component | Role today | Disposition |
|---|---|---|
| Transitional Actions page (`fullpage transitional`, `ActionsPanel`, `Picker`) | the only way to act in unmapped places and dungeons | **Keep, do not polish**; it disappears as places are mapped |
| Old character-sheet bodies inside Character > More (Beasts, People, Business, Alchemy, Martial, Orders) | detailed views of systems without dedicated interfaces | **Keep**; each gets a proper screen when its system is redesigned |
| `CharSheet` modal itself | no longer reachable | remove the dead wrapper in Step 7, keep the tab bodies |
| Delve room cards, delve report, victory modal (`EventModal`, `Play`) | old web-style cards | **migrate to the dialogue component** (Step 7) |
| Title, New life (Create), End of life, Legacy and unlocks, DevShell | web-style screens | **Title, End and Legacy: restyle with the rpg components** (cheap, no logic change); **Create waits for the age-10 redesign**; DevShell stays developer-only |
| `NoMapPanel` and web classes (`btn`, `card`, `seg`) in the transitional page | temporary | keep |
| Toasts | consolidated milestone notices and errors | keep as is |
| Placeholder icons, portraits, sprites, frames | procedural bitmaps and CSS borders | **no refinement**; replaced by the production assets |

## 8. Proposed Step 7 (for approval): "complete the essential interface foundation"
Sequence, each reviewable on the phone, UI only, no gameplay or save-format change:
1. **Settings:** control size, side (left-handed), tap-to-move, button visibility, text size, reduced motion, reset, live preview, honest audio placeholder.
2. **Save and Load:** slot list (Autosave plus three manual slots), save to slot, load, delete, all with confirmations; Continue from the title lists slots; export and import as text; clear storage warnings.
3. **Journal:** Pursuits (chains and legends, contract, commissions, enrolment, mentor) and Knowledge (the existing content in internal tabs); read-only, from existing state.
4. **Map:** selectable places with details, discovered and current markers, the schematic route diagram (if you want it), unmapped-place travel unchanged.
5. **Dialogue:** portrait slot (placeholder), bond-tier line, narrator style, paragraph pacing; migrate delve rooms, the delve report and the victory modal to it.
6. **Consistency pass:** one back and B rule, pad access to every control, landmarks and labels, unified page titles and icons; restyle Title, End and Legacy with the rpg components; remove the dead `CharSheet` wrapper.
Tests: each page's behaviour, that opening and browsing change no game state, slot save/load round trips and import validation (including damaged and old-version input), settings persistence and sanitising, portrait and landscape smoke checks for every page, pad reachability of every control, and the existing simulator parity. Independent audit afterwards (code-auditor); the save-slot and import code is the only part touching saved data (through existing functions, no format change), so no architect consult is expected unless you add a format change.

**Explicitly excluded:** illustrated map, real portraits and frames, audio, the quest system, education and progression screens, Chronicle, accomplishment and legacy redesign, any artwork integration, any gameplay change.

## 9. Decisions needed from you
1. Approve Step 7 as sequenced above, or reorder or trim it.
2. Map: include the schematic route diagram now (placeholder until the illustrated map), or details only?
3. Save: is text export and import acceptable as the backup mechanism (works in viewers without file access), with file download added where the browser permits?
4. Include restyling Title, End and Legacy in Step 7, or leave them as they are until the artwork arrives?
5. Journal: is a read-only Pursuits view built from today's chains, contracts, commissions and enrolments the right scope while a real quest system is a later redesign?
