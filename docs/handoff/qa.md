# QA handoff

## 2026-12-29: round after ChatGPT's review (#2, #3)
Tested `f092278` (private build) and `claude/world-development` at `c2ed308`. All by automated touch on an emulated phone in Chromium,
390x664 and 664x390. No physical device. WebKit is not installed here; the CI "Game review" run passed it on `8ed0990`, but that run opens
only the art test map, so **no play was checked in WebKit**. `scripts/verify.mjs` was not rerun in this round.

### Passed
- Season carryover: a job held one to four seasons still finishes, pays once and survives reload.
- Adult Start menu entries: nothing off screen with no way to scroll to it, portrait and landscape.
- Rotating during a townsperson's menu and a job scene keeps the scene and it can still be finished.
- Den chapters to the end, one route portrait and one landscape.
- `c2ed308`: the finished-job row names nobody. Mill race: move (grown), clear (grown and child), holt (child, first visit only), with reload.

### Findings
1. `f092278`: after a finished job held across a season, the row named the next job and an unrelated person. Fixed in `c2ed308`.
2. `f092278`, open: "Let the season pass" leaves the clock at 00:00. "Walk to Odo Brakes" then walks about 13 s to an empty stall with no word
   why. Every one of four cycles. The same hour means the mill race `lead` (needs Odo up, 06:00-22:00) is not set right after planning.
3. `f092278`, open: a child's Opportunities rows had no "Walk to" button in any of four cycles.
4. Low: a done mill race row reads "Done / Done".
5. Not tried: holt return visit; a child passing seasons under plan in the holt route (my driver did not advance the season).

### Baseline, mixed plan-and-go-out (rerun after the outing and its path are integrated)
- New life to the first choice (teacher): 9 taps, two automatic walks of about 20 s in all.
- Grown, plan one season, follow the first "Walk to" lead, four times: 2 taps to plan; every lead found nobody at 00:00; after waiting for
  day, 8 more taps to the first choice (the bench walk and tap are extra). The four choices were all parcel-round errands. Relationship
  changes over four seasons: +1 Odo, +1 Hollis; two other ties fell by 4 and 6.
- Child, same loop: no one-tap lead, so no choice was reached by following the list.

## 2026-12-29: after measurement, local merge of 8145f83 (world) and 3e4826e (systems), not pushed anywhere
Build and 1857 tests pass. Chromium, emulated phone. WebKit and `verify.mjs` not run. Walk time was not measured well: Odo stood next to the start point.
- Fixed: empty-stall walk; children get Walk.
- Child, 4 plans: a lead card each time. First choice 2 taps (person) or about 4 plus a D-pad walk (place). Before: no choice reached from the list.
  Three mill race scenes seen. Wren +6, Odo +6, parent -7.
- Adult, 4 plans: no card (the season-pass route never sets it) and no Walk at 00:00, so no lead. Parent -4, classmate -6, unexplained.
  The mill wall can still be walked to by hand at night.
- Holt return (child and grown) and several child seasons pass with reload. No "Next" line appeared to go stale.
- Judgement: the mill race gives one good reason to go out, once more a season later, and then none.

## 2026-12-29: combined build and the newest outings
- `d93fa2b` (code `8e4a67b`) behaves as the local merge did: child card and 2 taps to a choice; no adult card at midnight (known, with systems).
  Spot check of one plan each only.
- `72431d5` (world, not integrated): carter outing, den little one, otter lines pass by touch with reload; 107 outings and boot tests pass.
  Henna and Tobin answer Talk with "has nothing new to say". Scenery changes have no art there.
- Judgement: three outings give a good first year or so, not yet a habit.

## 2026-12-29: follow-on situations (world f025614 merged locally with systems 1ea0263)
Build and 1864 tests pass. All eight situations by touch (patched saves and classes) with reload; adult planning card shows and walks.
Waystation situations need a second look after the old hearth scene. Tobin labelled "Classmate". `verify.mjs` and WebKit not run.
Rules-level run of 24 seasons (not touch; den chapters, ties, wheel and grown stories left out): three builds stop meeting anything new
after season 7, 3 and 4. Going out is not yet a habit past the first two years.

## Recurring matters (world ebb8bfd on 1859639), checked 2026-12-29
Build passes, 1877 tests pass. Emulated phone Chromium plus rules-level multi-year runs. No physical device, no WebKit, verify.mjs not run.
**Verdict: fix the first item, then clear to merge.**
1. Successor keeps `outing:sit:*` flags (succession/index.ts removes only `outing:(story|chapter|helped):`), so townspeople credit the successor
   with the mentor's choices (D21). Confirmed by a scratch test. Add `sit` to that pattern and a test. Successors also get all twelve matters afresh.
2. One thing left unanswered stops every matter: a player who never takes the road held `joss3` for 35 of 60 seasons; a pending "what comes of
   things" scene blocked matters for 16 of 16 seasons.
3. The diary has no walk button for matter rows (only people rows get one), and the after-time card shows the matter only about every other
   season when the mill race is also waiting. Pre-existing UI behaviour (systems lane).
Passed by touch: a save with no outings gets nothing; reload keeps the matter; "Not today" keeps it; cures played start to finish across seasons,
plus several first and second parts for child and grown; "Walk there" reaches the waystation for both. Runs out after about 12 years of play
(36 matters child, 33 grown). Gold choices are free with an empty purse (by design). Nothing on the map shows that a matter is waiting.

**Recheck, 779fd9b merged with c06a53f: clear to merge.** Build and 1881 tests pass. A successor gets the "before you" line and the mentor keeps
their own (conditions evaluated both ways). A player who never takes the road settled 25 matters in 60 seasons (was 19); with an after-scene
ignored, a matter still comes every third season (was none). Rules-level only; the touch pass above was on ebb8bfd and was not repeated.

## First-session readiness, build 4c720af (2026-12-29)
Emulated phone Chromium, real taps: new child (portrait; landscape for the opening and schoolroom), grown at sixteen (portrait; a new story in
landscape too). No physical device or WebKit; verify.mjs not run.
**Verdict: nearly ready. Fix the midnight arrival first.** Town, leads and writing are strong. Since the last newcomer pass the child now gets
Walk buttons on the after-time card, and the first season at sixteen offers a new story.
Top three: (1) after "Let the season pass", "Walk there" arrives at 00:00, dark, nobody about, diary people "not about at this hour";
(2) the schoolroom interior is crude placeholder art, seen in the first minutes; (3) places cannot be found or seen: diary rows for spots have no
walk button, and nothing stands where a story waits.
Smaller: stacked notices cover the after-time card at sixteen; "Bramble is looking for someone" row stays after Bramble has left Millbrook.

## Daylight arrival (systems 4c9045f on 4c720af), checked 2026-12-29: clear to merge
Build and 1884 tests pass. By touch (emulated phone): grown after a season 00:00 -> 07:00 and the scene opens; a child from midnight the same;
a child in the morning gets plain "Walk there". Waiting changes the clock only (20 night waits in one season, by rules; touch diff shows clock,
action count and the usual season board refresh). The floating card hides behind a notice (notice injected to test). Not exercised: a night-only
walk, because no diary row I could build offers one; the fireflies sighting row ("Try night, below the orchard") has no walk button at all.
No landscape, WebKit or verify.mjs.

## Schoolroom and story markers (4c9045f + fce4ef1 + art patch), checked 2026-12-29: clear to merge
Build and 1886 tests pass. By touch, emulated phone, portrait and landscape: every person, the seat and the door in the schoolroom are reachable
and the room reads well. All 15 town marks draw the pennant (flags set in the save); one real cycle at the bridge: appears after a season,
settles, clears, stays cleared after reload. The waystation marker was not looked at.
Minor (art): the pennant is the same banner that hangs permanently on the square's lamp, and it is small, so it can read as decoration.
**Ready for DJ: yes, once integrated and the full checks pass.** No physical device, WebKit or verify.mjs here.

## New-life touch route (2026-12-31), for the game-review workflow
`node scripts/newlife-route.mjs --both` after `npm run build`; reports and screenshots in `tools/review/reports/newlife/` (already uploaded by the
workflow). Suggested step after phone.mjs: `node scripts/newlife-route.mjs --both 2>&1 | tee tools/review/reports/newlife.log` (`shell: bash`).
About 2.5 minutes per engine. Chromium portrait and landscape: 30/30, three runs, on 8efa9c6. **WebKit not run here** (not installed).
Note: a child's planned time always ends at 06:00, so the route reaches midnight by waiting on the bench. No real diary row is night-only today;
`walk.qa.test.ts` covers that branch with a made-up row.

## Town customs and hidden pennant (2026-12-31, emulated only, Chromium)
- 55da8ec (first three customs, merged on 382ad2b): build and 1894 tests passed; 12 visits over 15 seasons by touch, each paid once, survived reload; a successor got the "before you" openings. Portrait only.
- bb10e39 (nine more): 1904 tests passed; by rules one custom a season, none crowded out. Two alternate endings were misstated (Joss "stay", Hazel "leave"). Both fixed in a1a7aa3 (merged on 382ad2b: build and 1904 tests passed).
- 925ac4d (controls over a waiting pennant turn see-through; merged on 382ad2b: 1890 tests passed): orchard wall (Move right, both orientations, press still moves) and waystation (Go to, 664x390) behave as described. Minor: at 24% opacity with no background the "Go to" label is very hard to see.
- Not run: WebKit, verify.mjs, physical device.

## Customs by touch, and old saves (2027-01-01, on 353b5ec, emulated only)
- `node scripts/customs-route.mjs [--both]`: all twelve customs, portrait and landscape. Chromium 192/192 (about 6 min). The matter's ending is set by hand; everything after is tapped.
- `scripts/compat.qa.test.ts` (in `npm test`, about 35 s): saves written by a39566f, c189354 and 4c720af (`scripts/qa-saves`) load with nothing lost, live twenty more years, reload every season to the same values, and run all twelve customs. 18/18.
- World b309acf (town residents): build and 1914 tests; with the compat test merged, 18/18 after it was changed to compare saved values (an NPC with an undefined faction writes that key in a new place after reload; not a game fault). Nan, Joss, Aldous and Hazel met, asked and answered by touch from a c189354 save (portrait), met in landscape. Successor carry-over checked by code read only. Notes sent to World: they show as "Stranger"; on an old save they appear after the next season.
- World d91cc7e merged with Systems f46bb9c: build, 1947 tests. The compat test now answers the custom hand-over (it had stopped on it: 18/18 after). By touch: all four lesson chains (three steps each, Nan and Joss portrait, Aldous and Hazel landscape) and both hand-over answers pass. Remarks: a diary walk to a lesson ends on the person's menu, so one more tap on Talk; portrait landscape coverage is split, not doubled.
- Open: WebKit for customs-route.mjs (needs adding to .github/workflows/game-review.yml, the integrator's file).

## 2027-01-02: callbacks, season cutoff, succession (`claude/spatial-prototype` f0ab59a, Chromium, iPhone 13 portrait viewport)
- Custom callback (Bridge day "boards", Odo): chosen by touch, reload, heard once, no closeness from hearing it (2 to 2; the next visit's ordinary Talk added 1), no repeat on the following visits. A scene with one answer already read on the device passes as a toast (intended, `seenReplies.ts`).
- Cutoff (season of the choice set by hand): heard at 3 seasons old, not at 4 or 5.
- Succession, **bug A**: a hero with no calling cannot be succeeded. `succeed()` (`src/systems/succession`) passes class `''` to `newRun`, which throws "Choose a class"; the "Continue as" button does nothing. Repro: any opening life without a calling, take an apprentice, end the life.
- Succession, **bug B**: `autosave` (`src/ui/game/engine.ts`) discards the auto slot when a life ends. Closing or reloading on the end screen leaves no Continue and no load button, so the heir can no longer be chosen. A manual slot keeps the ended life but cannot load it either (`saves.ts`).
- With a calling: successor keeps the ended matter, is told it was the predecessor's, drops `town:` perks and custom history. Seen once by touch.

## 2027-01-02: bridge outcomes (world `a601118`) and the heir fix (systems `eb0a62a`), Chromium, portrait
- Boards: bridge choice by touch, then the old mark is there at once (A at the shallows). "Not today" keeps it, it survives reload, answering it (showed the Reeve, Hollis +6) ends it for good.
- Lamps: by day the shallows give the frog hint; at 18:00 the moth walk with Wren. "Not today", reload and reload with the scene open all keep it; answered once (learn), gone after reload.
- Neither change draws anything: `scenery:bridge_mended` and `scenery:custom_bridge_lamps` have no entry in `src/ui/world/art/scenery.ts`. Neither has a row in Opportunities or any pointer to it.
- Heir fix: with a calling, ended life keeps Continue and Load across two reloads, Legacy is counted once, and the heir can be chosen and survives reload. No apprentice: slot still cleared. Without a calling, choosing still throws "Choose a class" (bug A, open).
- Cosmetic: a classless life reads "Human , age 19".
- Not covered: the other answer in each new scene, landscape, WebKit.

## 2027-01-02: world `b7f4428`/`723e280`, Chromium
- Grown hero, no errands, 18-35, 8 seeds: no season without an open row, before or after. Seasons in a row with nothing new (no new row, no spoken notice): up to 67 on `f0ab59a`, at most 2 on `b7f4428`.
- Trust: all 8 scenes (Odo, Wren, Hollis, Bramble; warm and cool) by touch, one answer each, reload, gone. A distrusted person still offers the same work and gifts; only the confrontation is added (borrow/invite follow closeness). Outside Wren (otter flush, beech) I found nothing in event data or outings rules that sours them.
- Built works: tiles block; a hero saved on any of them is moved out and can reach town (the three verifier walks that stopped used the drawn map, not `asBuilt`). They are drawn only with art `345d6a9`; without it they are invisible walls. Art and world conflict in `src/ui/world/art/scenery.ts` (type line and added entries: take both).
- Pupil and retirement scenes: 14 of 14 (8 pupil ways, 6 retirement answers), portrait and landscape, reload, not offered again.
- Succession without a calling works with `56998f9` plus systems `6fb2ea2`, both by touch. `56998f9` alone still lacks the heir-slot fix.
- Not covered: second answers in trust scenes, WebKit, winter "after" pupil lines.

## 2027-01-02: one whole life by touch on 1e89f2c (Chromium, not a physical phone)

Creation, childhood, adulthood, natural death at 241, heir chosen, heir's first year, reload checks along the way (all unchanged, no page errors).
`scripts/keymoments.mjs` (old save; end of life; app closed; heir chosen; reload) passes 18/18 in Chromium, both orientations.
**Not run in WebKit:** it is not installed here. Ask: add `node scripts/keymoments.mjs --both` to `game-review.yml` after the build.

Ranked problems (owner in brackets):
1. [integration: social + world trust] Townspeople betray a grown hero at random (Odo at 16, Wren at 17; `betrayalRoll`, any relation >= 6 with
   loyalty < 25). Relation drops to <= -45, so `trust.wronged` then treats the hero as the wrongdoer ("You know what you did").
2. [world] The town dies and is not replaced (Hollis ~26, all four long before the elf's death; town work ends with Hollis), yet "Word in Millbrook"
   keeps announcing the dead (Nan's dye works, next Reeve) every few seasons for about 150 years.
3. [world] Dull stretches: after about 35, little but "Let the season pass"; 11 to 15 offered one errand only.
4. [ui + integration] Apprenticeship and so succession is out of reach from town play: 19 years of errands gave rank 1; apprentices need 4 or 5;
   "Take an apprentice" is not in the Millbrook menu. (An apprentice added by hand sent assassins repeatedly over an unpaid stipend.)
5. [ui] Confusions: the 29-year-old heir gets the "Sixteen" hint; "Next: Meet your teacher" repeats for years and after reloads; diary wording
   differs from the menu row; 8 to 10 row menus.

Job complications (world 5ce31b5): `twist.test.ts` passes; three met by touch and resolved. One unkept promise: sluice "carry it to Odo" says
"He will not let you pay for anything all week", and nothing gives that.

### WebKit and town population (8e2775b)
Key moments 36/36 in Chromium and WebKit, both orientations (Game review run 53301139301, dispatched on 231a13b; includes phone review and the
New Life route). Playwright's WebKit on Linux, not Safari on a phone. `newlife-route.mjs --both` now runs `keymoments.mjs`, so no workflow edit
is needed once this is integrated.

Town population, **before** fixes (`scripts/town-population.ts 8 150`: elf hero from 16, seasons only passed, so no settled folk from finished
matters; mean of 8 seeds):

| years | named (of 4) | everyone living | under 45 |
|---|---|---|---|
| 0 | 4.0 | 11.0 | 10.3 |
| 25 | 2.9 | 9.5 | 4.1 |
| 50 | 0.9 | 6.9 | 0.0 |
| 100 | 0.0 | 2.4 | 0.0 |
| 150 | 0.0 | 1.6 | 0.0 |

## 2027-01-02: recheck of fixes (3ec6156, with 4771ca0 checked separately)
- Betrayals: townspeople met then neglected, 40 seeds, ten years: 25/40 lives on e9f9bf2, 0/40 on 3ec6156 (30 and 500 gold).
- Town: named townspeople 4.0 of 4 at 150 years (was 0 by 100). Old save with dead townspeople gets successors.
- Apprentice from town play to heir: works by touch, reloads kept.
- Successor memory rows (weir, town seal): gone on 4771ca0.
- Key moments 18/18 in Chromium on 3ec6156. Still open: quiet years after about 50.

## 2027-01-02: late-life matters (85b5337)
Outings tests 239/239; "For the town book" by touch works, kept after reload. Five real life saves run to about 225: 3 to 7 matters each,
never bridge, school, toll, marker or round; for four of five all arrive between 50 and 80. Wording: memoir's "forty years your junior" is often false.
