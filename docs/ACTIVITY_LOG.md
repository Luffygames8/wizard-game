# The Activity Log (Step 6)

Player-facing record of what actually happened to the hero. Reachable from Start > Records > Activity. Architect-designed, auditor-reviewed. Code: `src/core/activity.ts`, probes in `src/systems/activity/`, screen `src/ui/rpg/RecordsPage.tsx`, tests `src/core/__tests__/activity.test.ts`.

## Three records, kept apart
- **Activity Log** (this): recent meaningful gameplay outcomes, bounded, newest first.
- **Journal:** quests, investigations, clues and objectives (its own page).
- **Chronicle:** major lifetime accomplishments and historical deeds. A placeholder tab for now; it arrives with the accomplishment and legacy redesign and is stored separately, so trimming the Activity Log never loses a deed.
- **Engine log** (`s.log`, diagnostics and flavour): untouched, still used by the simulator, never shown to players (a collapsed section appears only in test mode).

## What is recorded
Battle results and their rewards; purchases and sales (consolidated); items acquired, used or lost; attribute, maximum-resource and discipline-rank improvements; abilities learned (spells, styles, recipes); talents and marks discovered; education (enrolments, schooling, graduations); training results; crafting results (brewing, forging); important discoveries (new places); quest and chain developments; relationship milestones (a bond changing tier); titles, feats and injuries; meaningful narrative and world events, written as "Event title: what came of it" with any gains.

## What is not
Generic time passage, walking, waiting, resting, sleeping, equipping, equipment previews, menu navigation, internal calculations, diagnostics, background season upkeep and income, gold-only changes outside trading (fees, fares), events with nothing to report, refused or failed actions, closing or declining an event.

## How it works
1. **Frames.** Every committed decision runs in a frame (`withActivity`): `doAction`, an event `choose`, a season tick. The frame stack is keyed by the state object (a `WeakMap`), so a preview's copy writes only to itself. A failed or throwing decision writes nothing.
2. **Probes.** Opening a frame takes a read-only snapshot (gold, items across holders, base attributes and maxima, discipline ranks and XP, known spells and styles, relation tiers, talents, education, titles, injuries, discovered places...); committing diffs it. Probes only read `s.sys.<name>` when it already exists and run on every action, so they return ids and numbers only; names are resolved afterwards, for what changed. Base values are probed so equipment and previews never look like growth.
3. **Composition.** Milestones (a rank, a spell, a place, a tier) become their own entries (importance 2). Quantities become one consolidated entry worded by what the decision was: Bought/Sold (trade), Used, Crafted, Acquired/Lost, Trained (progress gained), or an event's reward. Systems add facts a diff cannot see with `notable()` (a battle won, a delve's outcome); inside a frame it attaches the frame's gains ("Defeated Wraith: gained 14 gold, Holy Symbol.").
4. **Consolidation.** Entries carry a merge key, and **a deal merges only into the newest entry**, within the same calendar day (training: the same season): anything recorded in between (a battle, a lesson, another kind of deal) is a boundary, and a later identical deal is its own historical entry. Entries carry a merge key: five purchases of the same goods in a day are one entry ("Bought Healing Draught ×5 for 60 gold."), repeated training in a season is one, repeated uses merge, exact duplicates collapse to a count. Merges never reorder entries and do not count as new for notifications.
5. **Notifications.** After a decision, at most one toast: the newest milestone, plus "and N more in Records". Never while an event card is open (it is announced when the card closes); never for routine gains. Failures keep their own message.

## Storage and retention
`s.sys.activity = { v: 1, seq, e: [...] }`, created lazily on the first entry; newest first; **at most 300 entries** (oldest evicted); only the newest 8 keep merge data; about 110 bytes per entry, so the block stays under 60 KB however long the life (tested over a full simulated life). Dates are stored as minutes since the run began and shown as "Spring 1263, day 82". Major accomplishments are not stored here (the Chronicle will hold them), so eviction loses only ordinary records. A successor starts with an empty log.

**Save compatibility (the CLAUDE.md exception): no SAVE_VERSION bump.** Additive, lazy, private; existing saves stay valid and read as empty; reading never creates the block; a damaged block is repaired deterministically (bad entries dropped, unknown kinds become "story"); nothing existing is transformed. Tests: older save without it, initialisation, saving, reloading, repair.

## Categories and filters
Kinds: battle, trade, item, training, skill, ability, education, craft, discovery, quest, relation, condition, world, story. Filter chips group them: All, Battles, Trade and items, Growth (training, skill, ability, education), Craft, Discoveries and quests, People (relation, condition), World and story. Each kind has a category icon (placeholder bitmaps until art).

## Presentation
Compact chronological rows (icon, one line of text, ×count, a small dated heading when the day changes); major entries are bold with a coloured edge; filter chips scroll horizontally; portrait and landscape both fit; no oversized cards.

## Known limits
- Crafting and research are recorded from what they produce or teach (items, recipes, ranks); a systems pass adding `notable()` or custom wording per action (smithing commissions, research) would read better. Probe coverage is the main gap: a system without a probe is silent about its private gains (safe, never wrong).
- Event wording uses the event title plus outcome prose; some outcomes read terse without context.
- Relationship milestones need an NPC with a relation record; companions and beasts are probed by party membership only.
- Gold-only costs outside trade are intentionally not shown (inn fee, fares).
- Recording adds about 13 percent to simulator time (negligible per action in play); it never changes outcomes (tested: identical records with recording on and off).
- Rewind (magic) restores the log with the rest of the state, which is consistent with undoing the action.

## Owner clarifications (after Step 6)
- The 300-entry limit is accepted. System-specific coverage and wording gaps are accepted for now and live in `docs/TECH_BACKLOG.md`; they are addressed as each gameplay system is redesigned.
- **Chronicle and legacy (not implemented):** major lifetime accomplishments, professional achievements, historical discoveries and significant personal deeds are kept in the Chronicle and are **not** subject to the Activity Log's retention limit. The future legacy system must distinguish historical accomplishments belonging to previous characters from achievements personally earned by the current character. A successor still inherits the world's consequences and records, never the predecessor's personal credit.
- **Simulator cost:** about 13 percent today is acceptable; keep measuring it as persistent NPC simulation, worldwide examination rankings, academic institutions and independent organisations arrive. The tested separation between recording and gameplay outcomes (identical final state with recording off) must be preserved.
