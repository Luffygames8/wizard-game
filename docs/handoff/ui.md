# Systems and interface handoff

## Done
- Bag: gear can be equipped or taken off from the item's detail, with the net change shown first. A change that would secure a victory or raise an event asks to confirm.
- Character: every row in a slot's list shows its net difference from what is worn.
- Fight: the last command's health change floats on each bar; log lines are marked dealt / taken / healed / warning and older lines dim; prepared abilities are one tap (they were two). Combat rules are untouched.
- Opportunities page and Start menu entry, listing world's `systems/outings`. The entry appears once the hero has come across something.

## Taps (counted from the code paths, not a timed playthrough)
- Equip a piece you are looking at in the Bag: 4 to 5 more taps before (Back, Character, slot, piece, Equip), 1 now.
- Use a prepared ability in a fight: 2 before, 1 now.

## Checks (after merging claude/spatial-prototype at 4c9900a)
- typecheck ok; `npm test` 1704 passed in 125 files; `skills:check` consistent; build ok (before that merge).
- Before the merge: `s19-verify` 25/25, `spatial-smoke` 220/220 (portrait and landscape, simulated). `touch-verify` 78/78, run before a last small Bag and fight layout fix.
- No save format change. No physical phone. The full browser set was not run.

## Outside the lane
- `scripts/spatial-smoke.mjs` (quality lane), in its own `shared:` commit: the Bag now offers Equip, so the old "no action" check was replaced.

## Requests / next
- Engine, owner decision already recorded (TECH_BACKLOG 1): equipping should cost no time; `smith_equip` / `smith_unequip` still take 15 minutes. Not changed here.
- Quality's finding (docs/QA_CHILDHOOD.md), first half done: the unmapped-place list folds away a child's refused grown-up actions into one line (276 UI tests, `spatial-smoke` 220/220, build ok). Still open for the coordinator: whether a child may let a season pass, which the walking menu hides and that list allows.

## Third slice (controls, responsiveness, onboarding)
- A and B act as the finger lands, also while another finger holds the D-pad (checked with two synthetic touches, both orientations).
- A quick pad tap inside the walking interval was dropped (reproduced in `quicktap.test.ts`, then fixed). `src/ui/world/driver.ts` is world's file: in its own `shared:` commit.
- A walking world works out the action list only when a menu shows it (about 10 ms a render on a desktop, timed in node).
- A hint points at gear that is carried and not worn.
- Opportunities shows a requirement as written (world writes a full sentence).
- Checks: typecheck ok, `npm test` 1717 passed in 128 files, `touch-verify` 78/78, `spatial-smoke` 219/220. The failure ("idle redraw rate is low", 14 fps against 12) also happens on claude/spatial-prototype at 440c5d1 without these changes (15 fps).

## Fourth slice (QA walkthrough, docs/QA_WALKTHROUGH.md)
- #1 Talk with nothing to say now says so on screen. #9 child-refused rows are folded and labels drop the name, bond and role.
- #10 the empty panel behind every scene was the old `.modal` sheet style catching `.rpg-sheet-back.modal`; the class is now `blocking`.
- #3 developer notes removed from the Awakening page; a marker stays until the awakening is looked at. #4 first hint says the awakening is at midnight; "Wait until the awakening" moved to the end of the menu.
- #2 places with no map say so, offer the map, and hide the action list while a scene is open. #6 the orchard question is in the Journal. #7 a season or a calling ends with a full list of what changed.
- Not done here: #5, #8, and #4/#7's missing content (world); QA_ACTIVE_VS_PASSIVE finding 8 (no drill or brewing place in Millbrook: world's facility lists).
- `shared:` commit: `scripts/opening-verify.mjs` no longer expects the provisional and not-implemented notes.
- Checks: opening 48/48, s18 47/47, touch 78/78, smoke 219/220 (same idle redraw failure as base). `morning-verify` fails identically with and without these changes (school door tap, teacher at six): for quality and world.

## Fifth slice (taps for a childhood on foot)
- Same scripted childhood as docs/QA_ACTIVE_VS_PASSIVE.md (seed 1, weekly plan, one throwaway copy of `scripts/active-vs-passive.ts` with the new rules applied): 66,344 taps before, about 38,400 after. Walking 31,980 to about 19,000, "Continue" 12,040 to 510, "Talk" rows 5,128 to 756; choices unchanged at 12,040. This is a script model, not a recording in a browser. The routine is not touched.
- A reply read before, with no change and no success or failure, passes as a line (Settings, Conversations: on by default; device preference).
- A person with nothing to choose but talking is talked to at once; their passing remark shows as a line.
- "Go to" under Start lists people and things already used in this life and walks there through doors, by the ordinary tap walk. Device preference (`arcane.ui.places.<runId>`), never in a save.
- `shared:` commit: `morning-verify` accepts talk opening at once; `spatial-smoke` counts the new sixth switch.
- QA: the tap model in `active-vs-passive.ts` does not know these rules yet; to re-measure, apply `onlyTalk`, `replyMemory` and the two-tap "Go to".
- Follow-up: five walkthroughs failed after integration because their steps were outdated, not the interface. `name: 'Talk'` also matched "Just talk" once talk opened at once, and a reply read before has no Continue. `scripts/lib/read-on.mjs` accepts the reply page or the passing line and fails if neither appears. orchard, s1-s6 and morning pass.

## Sixth slice (one-answer scenes)
- A scene with exactly one takeable choice, no price and no check, answers itself once it has been answered by hand in the same words (`soleAnswer`, `replyMemory.has` in `rpg/dialogue/seenReplies.ts`; same Settings switch). Scenes opened by looking at something are left alone. The engine already forbids declining such a scene, so no decision is removed; effects and time are the engine's own.
- Script model, seed 1, quality's `active-vs-passive.ts` rules: walked childhood 41,844 to about 38,600; town life 16 to 22 (7,115) to about 6,400. The desk stays far cheaper per tap. Most remaining taps are walking, then scenes with real options.
- Full `verify.mjs`: 27 of 28 (orchard showed that a second look must keep its words; fixed), then orchard, opening, s18 and stories re-run and pass.

## Seventh slice (walking; Opportunities)
- Walking already is one tap for anything in view (person, facility, sight or door: the walk ends by interacting; off screen needs more taps). No change made; quality's script now applies "Go to" to look spots too.
- Opportunities: a row for an open or active opportunity offers "Walk to <person>" when that person has been walked up to before (`knownPlaces`); it closes the menu and uses the same walk as "Go to". Checked by a throwaway extension of `stories-verify` in portrait and landscape.
- Checks: 1797 tests, `verify.mjs` opening, stories, spatial and touch pass; the other walkthroughs were not re-run.
- For world: at seventeen in Millbrook the engine offers alchemy gather and buy, martial drill and season, folktales, social rumors and temple services that no Millbrook facility lists, so they cannot be reached there (UI_DIRECTION puts activities in the world, not in a list).

## Eighth slice (time passing inside an action)
- An action taken from the map that lasts a day or more now says what came of it, how many days passed and a new season, as a passing line (`game/passed.ts`, used by `perform` in `Play.tsx`). Reported for `hear_folktales` and `martial_drill` (23 days in silence). No extra tap; rules unchanged.
- Full `verify.mjs`: 30 of 30. Phone-size check of drill and folktales in portrait and landscape through the test hook (the map spots themselves are on world's branch).

## Ninth slice (onboarding, goals, new-player findings)
- "Next": `onboarding/goal.ts` (first days from `firstDays.ts`, then an open investigation, then an opportunity under way). Shown in the Start menu and, for the first days, in the Journal; announced once when it changes and on loading. No persistent line over the world.
- The "Getting about" hint clears itself after a talk or a look. The hint chip wraps and carries an arrow. Notices no longer block taps.
- Testing thread's findings 1-6: walk to the person the row means; Plan your time starts with something chosen; planning and academies are listed last during the first days; a quiet season says it passed; the calling picker shows the revealed talents; hint readable.
- Checks: `verify.mjs` 29/30, the one failure (hint chip wider than the small-chip limit) fixed and s18 re-run. No save change.
- Not changed, for world or coordinator: academy names at ten are jargon (content).
- Follow-up: with no lesson and no interests (first morning at ten), Plan your time now offers only the longer stretches, says why, and can let the time pass at once. The Next notice waits until menus and pages are closed. Checked: typecheck, unit tests, build, a touch check of that morning, and the s4, s5, s6, s18 and opening walkthroughs.

## Tenth slice (how screens and fights read)
- Fights use the shared green, parchment and gold theme (fight.css only). Notices: themed, at the foot of the screen on full pages, hidden under the open menu. The dialogue portrait rule was squashing the Character portrait; now scoped. Resource names no longer clip.
- Checked: typecheck, unit tests, build, and the opening, morning, s18, s19 and smoke walkthroughs; screenshots both orientations. Full verify not run. Combat rules untouched, no save change.

## Eleventh slice (quality ranked findings on 3178b30)
- "Go to" offers the schoolroom door before the first lesson; local map places are numbered to match the key; "Next" drops the orchard line at 16 and over; the awakening chip lasts one season.
- Checked: typecheck, unit tests, touch walk to the schoolroom, opening, morning, s1, s18 and smoke walkthroughs. Full verify not run. No save change. For world: the orchard investigation cannot be finished after 16.

## Twelfth slice (review round: lead after planned time)
- A card after planned time: what changed (interest stages, people closer) and one lead from the Opportunities list, `Opportunity.lead` first. Optional: it goes on the next action, a tap or its close. No extra taps for planning, no engine or save change.
- Checked: typecheck, unit tests, touch check both orientations (card clear of controls), opening, morning, s4, s5, s6, s18, smoke walkthroughs.
- Also: "Walk to" appears only when the person can be reached now (otherwise it says they are not about), and no longer needs a first meeting in opening lives, so children get it.

## Thirteenth slice (the whole outing)
- Leads take turns; `Opportunity.at` gives a one-tap walk; a finished outing shows a card with what changed and `later`. Grown characters get the card after "Let the season pass". Drifting ties are named.
- Checked: typecheck, unit tests, a touch play of the mill race on a trial merge with world, opening, morning, s4, s6, s10, s12, s14, s16, s18, s19 walkthroughs.

## Fourteenth slice (day arrivals, walking to places)
- `opportunities/walk.ts`: one rule for the list and the card. Rows about a place get "Walk there" when going would open something. Before 06:00 the walk waits for morning (the existing spatial_wait action, to 07:00) unless the thing only works at night. No day or season boundary is crossed, nothing is restored or paid.

## Fifteenth slice (pennant under the controls)
- Where a control covers a waiting pennant (camera stopped at a map edge), that control turns see-through; nothing on the map moves. `rpg/places/marker.ts` mirrors the offset in world/art/scenery.ts, with a test. A tap on a covered pennant still presses the control.
- Checked: screenshots and class check at orchard wall (right arrow) and waystation (Go to, landscape) both ways up; tests, opening, s18, smoke, touch walkthroughs. Chromium only.

## Sixteenth slice (what an answer changed)
- A "What changed" note under a reply: story ending (world `data/outings/outcomes.ts`, picked up by glob once present), gold, things, closeness, interests, newly open diary rows, who has something new. `onboarding/consequences.ts`; nothing saved. Quick replies put it in the notice.
- Checked: unit tests, phone-size screenshots both ways up on one scene, opening, s18, smoke walkthroughs (run before the ending-sentence change). Chromium only; touch and full verify not run.

## Seventeenth slice (walk buttons for named places)
- Diary rows for most calling finds, the ward ring, the tally search and the three sightings named a place the walk table did not know, so they had no Walk button. Added to `rpg/opportunities/walk.ts`; walk.test checks finds and wheel steps against their marks. Unit tests only, not tapped through.

## Eighteenth slice (wait and walk)
- A row whose place or person is only there later today offers "Wait until HH:00 and walk there". Checked by touch: nine new walk buttons and three waiting sightings reach and open their scene, both ways up (Chromium).

## Nineteenth slice (choices that close a path)
- Warning above the choices on a lesson offer and a custom hand-on (`onboarding/stakes.ts`, by scene id). Shorter speaker head in short landscape. Checked by touch with world d91cc7e merged in a scratch worktree: walked to all four teachers, opened each offer, both ways up (one "Not today" needs a scroll). Hand-on warning by unit test only.

## Twentieth slice (from a played new life, ages 10 to 13)
- The after-time suggestion is made twice for a row and then left to the list (it repeated the same one for years). A change the reply already states is not said again. The awakening chip clears once the page is read by any way in; caption capitalised; the planning page no longer says to meet a teacher already met.
- Found by touch on a simulated phone (Chromium, portrait only). Fixes checked by tests and walkthroughs, not replayed.

## Twenty-first slice
- Character, Gifts tab shows childhood leanings from the `temper:*` flags (6 is the mark; flags from world da0d978). Older New Life saves show "(your guardian)" instead of "(your parent)" in dialogue, change lines, People and the awakening page; display only. Unit tests and build; not looked at on screen.

## Twenty-second slice (from a grown hero played by touch)
- Filing labels (npc, class, social) no longer show as scene tags; a long action says what it gave beside the days; a place lists what can be done before what cannot; gold already in the reply is not repeated under it.
- Found on a simulated phone (Chromium, portrait). Fixes checked by tests and walkthroughs, not replayed.

## Twenty-third slice (ended life with an apprentice)
- QA: the auto slot was cleared when a life ended, so a reload on the end screen lost the apprentice. It is now kept while there is a successor: Continue and Load open the end screen. Unit test only.

## Twenty-fourth slice: fewer taps in a town day
- Work just taken on, or moved to its next step, shows the "Next" card with a walk button where the hero stands (before: Start, Opportunities, the row's walk). The goal toast is not said on top of it.
- A walk asked for to a person (card, Opportunities, Go to) speaks to them on arrival when gifts are the only other thing on offer.
- One errand round by touch (Odo, Wren, Odo): 12 taps, against 16 going through Opportunities and 14 using Go to.
- Left alone: desk study, XP, the menu when a person has work to hand over or take, reply pages that report a change.

## Twenty-fifth slice: small and sideways screens
Measured in Chromium with world 723e280 merged (568x320, 320x568, 664x390, 844x390).
- Conversations: the 70 longest scenes show every choice without scrolling on small phones (very short landscape splits text and answers into two columns).
- A long answer keeps Continue on screen.
- End of life: who carries on sits right under the cause of death (it was below the fold at every size).
- Walk card, warning line and person menus were sound. The Start menu and Saved lives scroll as lists.

## Twenty-sixth slice: testing's whole-life findings (interface part)
- "Take a promising youngster as apprentice" is in the Start menu when the engine allows it (still needs Expert rank, which is balance and not changed here).
- The "Sixteen" hint is only for the young; each "Next:" goal is announced once per life, also across reloads.
- Person menus list gifts last and leave off an unaffordable one while another can be given.
- World's: diary hints worded differently from the menu row they point at.

## Twenty-seventh slice: progress you can see
- After practice, a season or planned weeks, the notice says what the discipline now stands at toward its next rank; Character > Abilities shows a bar for each.
- "How the fight ended" lists what changed (gold, items, closeness, level, discipline). Nothing is listed if the start of the fight was not seen.
- Boards and person menus fold three or more refusals behind "Show N you cannot do yet".

## Twenty-eighth slice
- Character screen: portrait and figure are drawn from the town artwork (they follow the hero sheet when it changes).
- Opportunities: what can be acted on first; "Later and finished" behind one line. Town screens and pickers fold three or more refusals.
- The "A:" hint waits under the map's name plate instead of crossing it.
- Figma rules: `docs/UI_FIGMA.md`.

## Twenty-ninth slice: large text and small screens
- The Settings text size also applies to fights, notices, the walk card, the Start menu and the Character details.
- Held sideways, the Start menu shows in two columns; on a 320-wide phone with large text it uses the width, and the Character title is no longer cut off.
- The walk card hides while a person or counter is open. "Martial level" now reads "Standing in arms".

## Thirtieth slice: menu pages on a small phone, and the front screens
- Title, new life, end of life and Legacy use the game's green, parchment and gold instead of the old purple and system light/dark look.
- The Legacy kind filter was squashed to a sliver; it shows again and reads "advanced class".
- Saved-life tags no longer run off a 320-wide screen; the Bag's view toggle and "More details" are easier to hit.

## Thirty-first slice

- Towns that are listed rather than walked (every town but Millbrook), and the screen inside a delve, now wear the game's green and gold.
- Fixed a fault from the thirtieth slice: the choosing sheets on the new life screen had unreadable titles (ivory on parchment).
- UI only. Checked in Chromium; no WebKit or physical phone.

## Handoff: known interface limits (2027-01-02, thread stopped for the move to direct Claude Code)
- No interface work is in progress. Everything through slice thirty-one is on claude/spatial-prototype.
- Checked in Chromium by viewport emulation only; no WebKit run by this thread and no physical phone.
- The delve screen's new colours were not checked by screenshot.
- Fight gains are not shown if the fight's start was not seen (for example a save loaded mid-fight).
- The Start menu scrolls on small screens and with large text, by design.
- The Map page and other menu pages got no restyle beyond what the slices above list.
- Figma rules are in docs/UI_FIGMA.md (limited read calls, no paid use).
