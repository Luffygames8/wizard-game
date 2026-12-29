# QA: Millbrook at sixteen and older, and the fewer-taps change

Played at phone size in Chromium touch emulation (390x664 portrait, one chapter also 664x390 landscape). No physical device.

## Works (integrated build f5c54a0)
- All four second chapters, reached from both endings of each childhood story: offer, visit, report, reward.
- Saves made on the previous build (8d93fdd) at ten and at sixteen load and reach all of it.
- A reload partway through a chapter keeps the step.
- All six town errands, one a season; no second one in the same season; an unfinished one carries over.
- All six discoveries (five callings and none), each giving its item.
- `node scripts/verify.mjs`: 28 of 28 passed on f5c54a0.

## Findings
1. **Nothing at sixteen points to the new content** (world). Repro: finish the four childhood stories, reach sixteen, open Start, Opportunities: no later chapter and no town work is listed. Each appears only after it is accepted by talking to the person, and the discovery only after one errand.
2. **Townspeople are away when time skips end** (world, older behaviour). Growing up leaves the clock at 06:00 and "Let the season pass" at 00:00; Odo, Wren and the Reeve are not out until about 08:00.

## Fewer taps (interface c735bd2, not yet integrated when measured)
Checked by hand: a person with only Talk opens the scene at once (all four, as a child); a reply already read passes without Continue
the second time; "Go to" walks to a known person in two taps and opens their panel.

`UI_CUTS=1|0 ONLY=child|adult SEEDS=6 npx vite-node scripts/active-vs-passive.ts`, mean taps per life. The counting of the three rules is a model.

| life | old taps | new taps |
|---|---|---|
| child, routine | 298 | 262 |
| child, walked every day | 65,497 | 41,868 |
| child, 30 days of walking | 7,235 | 4,802 |
| adult, active (no town content) | 3,170 | 2,448 |
| adult, with town content | 10,246 | 7,621 |

Child outcomes are identical both ways. Adult outcomes differ by a few percent between the runs (opening a menu earlier builds the notice
board earlier), so adult figures are approximate. "Only Talk" helps mostly children: grown heroes have gift rows.

## Sixteen-and-older content against standing still (6 seeds, ages 16 to 22, new taps)
| adult | taps | discipline XP | gold | relation gained |
|---|---|---|---|---|
| desk study | 638 | 2,247 | -97 | 1 |
| active | 2,448 | 1,773 | 360 | 106 |
| active plus town content | 7,621 | 1,700 | 580 | 173 |

The town content now gives gold and friendship that standing still does not. Study at the desk is still far the cheapest way to raise a discipline.
A child who walked the town reaches on average 3 of the 4 chapters, the discovery and 24 errands as an adult in this script.

## Later the same day
**c735bd2 verification.** Five walkthroughs (orchard, s1, s2, s3, s6) failed on it because their helpers expected the old taps: a "Talk"
row that is now skipped (and a search for "Talk" also matched "Talk about something else"), and a Continue page for replies already read.
The game behaved correctly; a stray tap through from the A button was ruled out by touch and click. With the helpers updated (this branch)
the five pass on c735bd2 and still pass on the f5c54a0 line. No single full run of all checks was green on c735bd2.

**World e1f0f90 (merged locally with c735bd2, not the integration build).** Both findings above are fixed: the later chapters and town work
are listed at sixteen before they are accepted, and the four townspeople are out at 06:00. Small wording point (world): the new rows read
"Odo Brakes · Odo Brakes". Town practice, same script, 6 seeds, ages 16 to 22:

| adult | taps | discipline XP | gold |
|---|---|---|---|
| desk study | 638 | 2,247 | -97 |
| active | 2,448 | 1,773 | 360 |
| active plus town content | 7,951 | 2,787 | 858 |
| the same after a walked childhood | 7,688 | 2,725 | 857 |

Going into town now ends ahead of desk study on total discipline XP (about 24% more over six years). Per tap the desk is still about ten
times cheaper (352 against 35 per 100 taps).

## East road and the second tap cut
World 27a0fed (east road): played by touch at phone size from older saves, as a child and at sixteen (door both ways, milestones, cache,
cart, four seasonal gifts, lookout, reload on the road, Aldermere and back, a child equipping the boots). `verify.mjs` 28 of 28.

Interface b612c26 (one-answer scenes), 6 seeds, the script now also using "Go to" for look spots. Not yet integrated when measured.

| life | old taps | new taps |
|---|---|---|
| child, routine | 317 | 278 |
| child, walked every day | 64,639 | 37,862 |
| adult with town content | 10,632 | 7,052 |
