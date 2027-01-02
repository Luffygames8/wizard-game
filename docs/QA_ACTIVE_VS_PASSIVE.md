# QA: playing against letting time pass

## Verdict
The owner's complaint holds **per tap, at both ages**. It does **not** hold per game day.
- **Child, 10 to 16:** playing by hand costs 119 times the taps (34,790 against 293). It buys 1.6 times the discipline, the same character XP and levels, the same gold and items, 5.8 times the relationship gain and 4 times the distinct scenes.
- **Adult, 16 to 22:** pure standing still (season, rest, wait) earns nothing and loses relationships. But sitting at the schoolroom desk and studying a week per tap gives 4.6 times the discipline XP per tap of a full round of town (341 against 74.5 per 100 taps), and more per day too (100 against 84).
- Only going out earns adults gold (+374 against -90) and relationship gain (80 against 0 to 1.2).

## Update: the new Millbrook and its outings (`claude/world-development` at `167b868`, childhood only)
The tables below are the old map. The script now also takes every outing and looks at every spot, and was rerun on that commit (20 seeds).
| child, 10 to 16 (mean per life) | routine | by hand, old map | by hand, new map |
|---|---|---|---|
| taps | 328 | 34,790 | 66,073 |
| character XP | 2536 | 2543 | 2708 |
| gold | 87.5 | 87.5 | 111 |
| items | 0 | 0 | 1 |
| relationship gained | 63 | 365 | 382 |
| distinct scenes | 42 | 173 | 204 |

Playing on foot now pays something waiting cannot (about 170 more XP, 23 gold, one potion) and shows 31 more scenes. Per tap it is still far
behind, and the gain is small over six years because each job pays once a season. The scripted player walks to everything every day, so its
tap count is a ceiling on effort rather than what a person would spend. Adult outings were not exercised.

## Update 2: the townspeople's stories included (`claude/spatial-prototype` at `dab6826`, childhood only)
By hand, against the unchanged routine (2536 XP, 87.5 gold, 0 items, 63 relationship, 42 distinct scenes): **2768 XP, 111 gold, 3 items
(the keepsakes and a potion), 389 relationship, 211 distinct scenes**, for 65,925 taps against 328. The extra over the first outings is
about 60 XP, two items and 7 scenes. Adult figures are unchanged. Same script, 20 seeds; the same limits apply.

## Update 3: grown life to 45, with the new content (world `d91cc7e` and systems `337715c`, 8 seeds)
Run with `LATER=1 SEEDS=8 WORKERS=4 npx vite-node scripts/active-vs-passive.ts` (about 13 min). Each life is a walked childhood, then one of five ways to live from 16. "Once a season" is one round of the town, then either one tap to pass or a week at the desk at a time. Means per stretch.

| ages 16-22 / 22-35 / 35-45 | taps | character XP | discipline XP | gold | relationship gained | new scenes |
|---|---|---|---|---|---|---|
| pass only | 48 / 104 / 80 | 0 / 0 / 0 | 0 / 0 / 0 | -120 / 0 / 0 | 0 / 94 / 3 | 0 / 0 / 0 |
| desk only | 648 / 1092 / 1032 | 3331 / 4043 / 3200 | 2573 / 784 / 0 | -120 / 47 / 53 | 0 / 98 / 6 | 2 / 3 / 0 |
| once a season, then pass | 5395 / 10832 / 7587 | 1267 / 247 / 42 | 1534 / 471 / 79 | 103 / 167 / -170 | 87 / 193 / 41 | 162 / 62 / 14 |
| once a season, then desk | 5358 / 10334 / 7132 | 4569 / 6731 / 4878 | 2894 / 850 / 144 | 201 / 76 / -73 | 93 / 156 / 44 | 159 / 51 / 12 |
| town every day | 8574 / 16567 / 11703 | 2691 / 2672 / 947 | 2932 / 1895 / 401 | 960 / 1873 / 1122 | 100 / 257 / 81 | 171 / 68 / 18 |

- **Waiting still wins on character XP and levels** (3, 3, 1 levels at the desk against 1, 0, 0 for a season visitor), at a fraction of the taps. This is the gap, widest after 22.
- Pure passing earns nothing. The town wins money (daily only; once a season is small and negative after 35), relationships, matters, customs and lessons.
- New scenes run thin: 160 at 16-22, about 60 at 22-35, about 14 at 35-45.
- 2 of 8 desk-only lives ended at 23 and 25 with sanity and stamina at 0 (the script never rests them), so their later stretches average 6 lives.
- Limits: the script walks to everyone and everything, so its taps are a ceiling. Discipline and character XP are different tallies.
- Five later-life matters (`099df0d`): all reach their third part by 55 in forced states (matters ended, town settled, a custom handed on, an apprentice). Rules only, not touch-played; how often a real hero qualifies is untested.

## Update 4: town experience and seasonal finds (world `6e59c7e`, 8 seeds, same script)
Character XP per game year (16-22 / 22-35 / 35-45): desk only 555 / 419 / 360; once a season then pass 869 / 456 / 264; once a season then desk 1329 / 956 / 742; town every day 1106 / 583 / 337. A season visitor now out-earns the desk to 35; after 35 the desk alone is still ahead of a visitor who does not also study. Passing time still earns nothing.

**Trap found (also in `claude/spatial-prototype`):** on `millbrook_road`, Henna stands at (32,7) from 08:00 to 19:00, the only way out of the waystation tile (32,6). A hero inside when she appears cannot walk out until she leaves or time is skipped from the menu. It stopped two of the eight daily-town lives.

### Update 4 figures per season, per 100 taps and per minute
Character XP, from the same eight-life run (a season is 90 game days). Per 100 taps = XP / taps x 100. Minutes are **not measured**: they assume 2 s a tap and no walking animation, which flatters the town rows.

| strategy | per season 16-22 / 22-35 / 35-45 | per 100 taps | per minute (assumed) |
|---|---|---|---|
| desk only | 139 / 105 / 90 | 514 / 401 / 348 | 154 / 120 / 104 |
| town day each season, then pass | 217 / 114 / 66 | 81 / 45 / 29 | 24 / 14 / 9 |
| town day each season, then desk | 353 / 239 / 186 | 135 / 101 / 88 | 41 / 30 / 26 |
| town every day | 283 / 165 / 84 | 68 / 44 / 25 | 20 / 13 / 8 |

Passing the season earns no character XP. Town play also earns goodwill, items and matters that the desk does not.

## Method (measured)
`npx vite-node scripts/active-vs-passive.ts`: 20 seeds, families rotating, 3 worker processes, about 4 minutes. Only player actions are used. Adults all start from the same sixteen-year-old as the `child: routine` run of that seed, with no calling taken.

| strategy | what it does |
|---|---|
| child idle | "Plan your time" with nothing chosen, "Until something happens", then "Carry on as before" |
| child routine | meets teacher and guardian, one lesson, one session of one interest, then the same with lessons and interest |
| child active | a day by hand (lesson, two rounds of everyone, places to look, sleep), then "Plan your time" for one week, repeated |
| child active daily 30d | the by-hand day every day, first 30 days only |
| adult season / rest / wait | "Let the season pass" / "Rest" / bench "until morning", repeated |
| adult desk | schoolroom seat, "study a week", examination when offered |
| adult active | wait to 10:00, talk to everyone, notice-board contract, a day's study, examination, career work, sell, rest if tired, sleep |

**A tap is one UI press.** Walking to a destination on screen: 1 (12 by 22 tiles visible, portrait 390x844; farther needs more; each door is one). Person: tap them, tap "Talk". Facility: tap it (or press A when already beside it), tap the row. Each scene choice 1, each "Continue" 1. Start-menu entry 2 (Start, entry), 3 with a picker. Plan page first time 5 or 6, then "Carry on as before" 1, or 3 after a held stop; planned week 3 or 4. Scrolling, reading and movement time cost nothing. The common opening (awakening) is not counted.

**Units.** Child "discipline" is the practice tally; adult is track XP. **Do not compare the two.** "Scenes" counts choice screens answered; "distinct" counts different events among them. "Gold" is net of debt. "Relation gained" sums rises only; "net" includes falls.

## Totals per life: mean (min to max)
| strategy | days | taps | discipline | char XP | gold | relation gained | relation net | scenes | distinct |
|---|---|---|---|---|---|---|---|---|---|
| child idle | 1953 | 90 (88-92) | 0 | 0 | 87.5 (0-300) | 41.7 (38-46) | -13.3 (-17 to -9) | 27.6 (27-28) | 23 |
| child routine | 1953 | 293 (180-422) | 253 (200-470) | 2536 (2331-2685) | 87.5 (0-300) | 62.7 (56-116) | 7.7 (1-61) | 74.2 (48-88) | 42.4 (39-45) |
| child active | 1953 | 34790 (31755-37493) | 399 (331-471) | 2543 (2340-2691) | 87.5 (0-300) | 365 (352-425) | 310 (297-370) | 8345 (7622-8998) | 173 (170-176) |
| child daily 30d | 30 | 3729 (3662-3802) | 15.1 (13.2-17) | 45 | 0 | 106 (104-108) | 106 (104-108) | 925 (907-943) | 115 (113-117) |
| adult season | 2160 | 48 | 0 | 0 | -89.5 (-306 to 0) | 0 | -80.9 (-156 to -36) | 0 | 0 |
| adult rest | 2160 | 204 | 0 | 0 | -89.5 (-306 to 0) | 0 | -80.9 (-156 to -36) | 6 | 1 |
| adult wait | 2160 | 4332 (4332-4334) | 0 | 0 | -89.5 (-306 to 0) | 0 | -80.9 (-156 to -36) | 6 | 1 |
| adult desk | 2163 | 635 (630-648) | 2166 (1436-2665) | 2896 (2331-3462) | -89.5 (-306 to 0) | 1.2 (0-6) | -76.1 (-151 to -36) | 2.1 (2-3) | 2.1 (2-3) |
| adult active | 2180 (2160-2203) | 2491 (2031-3148) | 1839 (1626-2136) | 1825 (1514-2202) | 374 (-162 to 623) | 80.3 (0-165) | -14.7 (-113 to 107) | 291 (209-394) | 26.3 (23-29) |

Levels gained: child 6 (routine and active), 0 idle; adult desk 3, active 2, others 0. Items: none in childhood; adult desk 2.2, others 0. Walking is 28% of the active child's taps.

## Per 100 taps, and per 100 game days (means; ranges in the script output)
| strategy | disc/tap | XP/tap | gold/tap | rel/tap | distinct/tap | disc/day | XP/day | gold/day | rel/day | distinct/day |
|---|---|---|---|---|---|---|---|---|---|---|
| child idle | 0 | 0 | 97.6 | 46.4 | 25.6 | 0 | 0 | 4.5 | 2.1 | 1.2 |
| child routine | 94.2 | 901 | 32.6 | 23.5 | 15.1 | 12.9 | 130 | 4.5 | 3.2 | 2.2 |
| child active | 1.1 | 7.3 | 0.3 | 1.1 | 0.5 | 20.4 | 130 | 4.5 | 18.7 | 8.9 |
| child daily 30d | 0.4 | 1.2 | 0 | 2.8 | 3.1 | 50.2 | 150 | 0 | 353 | 383 |
| adult season | 0 | 0 | -186 | 0 | 0 | 0 | 0 | -4.1 | 0 | 0 |
| adult desk | 341 | 456 | -14.1 | 0.2 | 0.3 | 100 | 134 | -4.1 | 0.1 | 0.1 |
| adult active | 74.5 | 73.6 | 15.4 | 3.2 | 1.1 | 84.4 | 83.8 | 17.1 | 3.7 | 1.2 |

Child gold is only the purse handed over at sixteen, the same in all three; "gold per tap" there means nothing.

## Findings
"New life" means the title screen's New Life, played past the awakening to the first morning.

1. **Character XP cannot be raised by playing as a child** (2536 routine, 2543 active). *Repro:* attend every lesson for one season, then in another add classmate activities and practice; character XP rises the same, because only 3 sessions a week pay (3 XP each, 120 a season). *Owner:* coordinator, `src/systems/childhood/ledger.ts`.
2. **The routine collects most of the training for almost no taps.** *Repro:* after one lesson and one practice session: Start, Plan your time, choose the interest, "For: Until something happens", Let the time pass, then keep tapping "Carry on as before". *Owner:* world, `src/systems/morning/week.ts` (the same effects as by hand, by design); caps in `ledger.ts`.
3. **Childhood's content is largely used up in a month.** 115 distinct events in the first 30 days of daily play, 173 in the whole childhood. The active child answers 48 choice screens per distinct event. *Repro:* talk to everyone twice a day for 30 days, then keep going: menus and known scenes repeat. *Owner:* world, `src/data/story`, `src/systems/morning`.
4. **At sixteen the town goes quiet.** An active adult meets 26 distinct events in six years and raises 1.9 people. *Repro:* after the sixteenth birthday talk to Odo, Hollis, Wren and Bramble: their childhood scenes and the weekly small moments no longer open. *Owner:* world, `adultScene` in `people.ts` and `smallDay` in `small.ts` (both require a child) under `src/systems/morning`.
5. **The adult desk beats going out.** *Repro:* at sixteen walk to the schoolroom seat and pick any "...: a week"; repeat (2 taps a week), sitting an examination when offered. *Owner:* coordinator, `src/systems/study/index.ts`; world, `school_seat` in `millbrook.content.ts`.
6. **The paying job is itself a time skip.** Contracts take 1761 of the active adult's 2180 days: 39.7 taken, about 45 days each. Rest takes 275, career leads 47, everything else under 100. *Repro:* take a notice-board contract and read the date before and after. *Owner:* coordinator, `src/data/institutions` (contract `slots`).
7. **Passive adulthood pays nothing and costs something.** No XP, no levels, gold -90, relations -81, one distinct event under rest or wait and none under season. So the pure "stand still" buttons are not the problem for adults. *Repro:* at sixteen, Start, "Let the season pass", 24 times. *Owner:* none needed for rewards.
8. **Some adult actions have no button in Millbrook.** At sixteen the engine lists for example `martial_drill`, `alchemy_buy`, `alchemy_brew` and `hear_folktales`, but no Millbrook facility or Start entry offers them, and the Actions page is not reachable from a mapped place. *Repro:* search the schoolroom, board, stall, bench, inn and Start menu for a drill. *Owner:* systems/UI, `src/ui/game/Play.tsx`; world, facility lists.
9. **A morning lesson can fail to clear "go to a morning lesson".** *Repro:* report an orchard finding and give leave to mention it in class; wake at 06:00 and take the lesson at once (classmates arrive at 08:00). "Plan your time" still says "Something at the schoolroom needs you in person first". A lesson at 09:00 clears it. Seen on seeds 1 to 3 with the 08:00 wait removed from the script. *Owner:* world, `src/systems/morning/orchard.ts` and `week.ts`.

## How it feels (inference, not measured)
- The routine's 293 taps against about 35,000 will make hand play feel like unpaid work, since XP, levels, gold and items are identical. What play buys (relationships, scenes) is what the player cannot see as a number going up.
- After the first month, repeated menus probably read as "nothing left here".
- For adults the feeling is likely "the desk and the job do the progressing; the town is decoration". The measured part is findings 4 to 6.
- Levers to consider: something only presence gives (XP outside the season cap, items, coin), new town scenes after sixteen, and study per tap no better than a day spent out.

## Limits of this simulation
- A script, not a person: fixed choice rules (plain = simulator driver's neutral answer; active = least-chosen non-refusal), so no skipping of dull people and no hunting for the best answer. A smarter active player would use far fewer taps than 34,790; per-tap figures for active play are a floor.
- The full childhood "active" is one hand day per week, not every day; daily play is measured for 30 days only.
- Not exercised: gifts and other rows on a person's panel, sparring, academy applications and study, taking a calling, travel outside Millbrook, buying, equipment and stat points. No fight occurred. An academy assessment is sat only by the active child.
- Tap counts are modelled from the UI code, not recorded in a browser. Viewport size changes walking taps. Selling would need one more tap for the Sell tab (2.5 sales per life).
- No enjoyment, reading time or wall-clock time is measured.
