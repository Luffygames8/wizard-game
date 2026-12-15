# Acceptance matrix (Phase 13)

The owner's specification §60 is not in this repository. Its acceptance criteria are restated in the roadmap as the
"Done when" conditions of §6.1–6.26 and of Phases 0–12, and those are the criteria listed here.

Every criterion is covered either by an automated **test** (file › test name) or by a documented **manual check**
(how it was checked, and the result). Test paths are relative to `src/`.

## Systems (§6)

| § | Criterion | Covered by |
|---|---|---|
| 6.1 | The calendar advances across minutes, hours, days, weeks, seasons and years with no skipped or repeated time, including across save, load and mode changes | test: `core/__tests__/foundations.test.ts` › calendar › *advances by minutes…*, *survives save and load mid-block…*, *endSeason lands exactly…*; `institutions/academylife.test.ts` › *academy mode and the academic calendar survive save and load* |
| 6.1 | The same action takes different time for different distances, recipes or facilities | test: foundations › *travel time depends on distance and mount speed*, *actions can declare context-dependent durations* |
| 6.1 | A month-long planned study block stops when an event interrupts it | test: foundations › *a planned block stops when an event interrupts it* |
| 6.2 | Across 200 simulated lives, trigger ages peak in the late academy years and early triggers are rare | test: foundations › *trigger ages over 200 lives peak in the late academy years* |
| 6.2 | *(replaced in v12)* There is no doom clock: no mode, age or season can start or advance one | test: foundations › *no doom clock*; removal › *nothing of the Calamity or stagnation is left in the content* |
| 6.2 | *(replaced in v12)* An academy student and a wanderer of the same seed reach the same age in the same world; modes gate actions, not the calendar | test: foundations › *a character who skips the academy and one who attends reach the same age…* |
| 6.3 | A blocked action called directly in academy or dungeon mode is refused with a reason; a dungeon is left only through its own exits | test: academylife › *term time is academy mode: adventuring is refused, even by direct call*; `lore/lore.test.ts` › *inside a dungeon, travel, town and academy actions are refused, even by direct call* |
| 6.3 | The mode survives save and load | test: academylife › *academy mode … survive save and load*; lore › *an active delve survives a save and resumes in dungeon mode* |
| 6.3 | Leaving a mode restores world mode with records intact | test: academylife › *breaks and leave return the world; records and friendships are kept*; `childhood/childhood.test.ts` › *coming of age…* |
| 6.4 | Same race, different families and regions: different childhood events, resources and mentors | test: childhood › *two families of the same race have different childhoods* |
| 6.4 | Ordinary talent can still reach high rank | test: `study/study.test.ts` › *Ordinary talent reaches high rank by persistence, more slowly than Gifted* |
| 6.4 | Every race's budget, strengths and weaknesses appear on the creation screen | manual: `ui/game/Create.tsx` shows the chosen race's point budget with its reasons (strengths and weaknesses) and its description; the iPhone 13 screenshot of the creation screen was checked (Phase 13 phone pass) |
| 6.5 | A life from age 0 reaches age 10 with several choices a year | test: childhood › *reaches age 10 with several choices a year* |
| 6.5 | Children cannot take adult actions | test: childhood › *children cannot take adult actions, even by direct call* |
| 6.5 | Family, classmates and mentors age with the world | test: childhood › NPCs age with the world (2 tests) |
| 6.6 | A scholar who never fights still gains levels | test: foundations › *a non-combat scholar levels up and gets stat points that survive save and load* |
| 6.6 | Level-up shows an allocation screen; points persist | test: same (persistence). manual: the action "Allocate a stat point" (`core/character.ts`) offers one choice per attribute while points remain, and the Self tab shows the points left |
| 6.6 | Combat is not the default or fastest source of character XP | test: foundations › *combat is not the richest source of character XP* |
| 6.7 | Master in one discipline, untrained in another | test: study › *a character can be Master in one discipline and untrained in another* |
| 6.7 | No rank above the first by XP alone | test: study › *no rank above the first is reachable by XP alone, in any discipline* |
| 6.8 | A meta-unlocked hybrid grants nothing until in-life requirements are met | test: `paths/paths.test.ts` › *a meta-unlocked hidden class grants nothing…* |
| 6.9 | A student who enters at 16 finishes year 4 around 20 | test: academylife › *a student who enters at 16 … graduates at about 20* |
| 6.9 | Faculty differ, and it shows in results | test: academylife › *faculty are named people whose teaching differs from research* |
| 6.9 | Leave during a break, then return: records and relationships kept | test: academylife › *breaks and leave return the world…* |
| 6.9 | Graduation rank changes later opportunities | test: `institutions/grad.test.ts` (new, 2 tests): honours, merit or pass changes guild entry fees, contract pay and mentor fees |
| 6.10 | Found an academy, hire faculty, open a department, admit students; prestige, finances and graduate quality respond | test: `business/business.test.ts` › *an owned academy: hire faculty, open a department, admit students…* (new) |
| 6.10 | An apprentice successor continues running it | test: same test (succession part); `succession/succession.test.ts` › *a successor runs the founder's academy* |
| 6.11 | C rank without winning a fight | test: `institutions/adventurers.test.ts` › *a non-combat character reaches C rank* |
| 6.11 | Rank exams, rivals and rank-specific assignments occur | test: adventurers › *rival adventurers appear and progress*, *special assignments need rank 2…*; `institutions/guilds.test.ts` › *promotion needs standing + guild contracts, then a built-in trial* |
| 6.12 | No beast ever needs food | test: `beasts/beasts.test.ts` › *no beast ever needs food*; `beasts/bonding.test.ts` › *no beast in the game has a food cost* |
| 6.12 | Two species reach bond 3 through different experiences | test: bonding › *two species reach bond 3 through different required experiences* |
| 6.12 | One species from different habitats has different affinities | test: bonding › *two beasts of one species from different habitats…* |
| 6.13 | Folktale → investigation → site → knowledge → a new technique | test: lore › *a folktale leads, through investigation, to a hidden site…* |
| 6.13 | A combined technique has a mechanic neither parent has | test: lore › *a combination has a mechanic neither parent has* |
| 6.14 | Travel, town and academy actions refused in a dungeon, including by direct call | test: lore › *inside a dungeon, travel, town and academy actions are refused* |
| 6.14 | Reloading inside a dungeon cannot reroll loot or reset a cleared chest | test: lore › *reloading inside a dungeon cannot change loot…* |
| 6.14 | Hidden dungeons are found in a small share of simulated lives | test: lore › *hidden dungeons are off the map and rare to find unaided*. sim (Phase 13): 0–6 of 16 lives per bot (median of the five class bots 5/16) |
| 6.15 | Every item can be sold and keeps its identity | test: `trade/items.test.ts` › *every artifact can be sold and keeps its identity and history* |
| 6.15 | A unique cannot appear twice in a life; it moves in the next life | test: foundations › unique items (2 tests); items › *a unique cannot drop twice…* |
| 6.15 | Two builds use lower-stat items for their effects | test: items › *lower-stat gear can suit a build…* |
| 6.16 | A journal never shows an undiscovered recipe | test: items › *journals never show an unknown pattern…* |
| 6.16 | Studying a rare tome unlocks what could not be learned otherwise | test: items › *a lost spell is unusable by rank alone, and usable once its tome is studied* |
| 6.17 | A small specialist town stocks something a capital does not | test: business › *a small specialist town stocks something neither capital does* |
| 6.17 | Merchant offers differ by merchant type | test: business › *offers for the same item differ by merchant type* |
| 6.18 | An unattended business earns less | test: business › *a business left unattended earns less…* |
| 6.18 | Staff quality and upgrades change output | test: business › *staff quality and upgrades measurably change output* |
| 6.19 | Both cities reachable, with events and merchants, and in simulator travel | test: business › *both capitals are reachable by ordinary travel…*. sim: capital visits counted (Phase 9 report) |
| 6.20 | A childhood friend met decades later has their own career | test: childhood › *childhood friends … grow up alongside them*; business › *NPCs change careers, open businesses and retire* |
| 6.20 | A rare variant drops materials its ordinary form does not | test: bonding › *rare variants appear and are stronger*; business › *monsters are met where they live; rare variants are rare*. business › *a rare variant drops from a richer loot table than its ordinary form* (new) |
| 6.21 | Rare traits are rare and can't be farmed | test: paths › *rare traits are rare at birth*, *awakening cannot be farmed* |
| 6.21 | A character believed profane can be shown to be otherwise | test: paths › *a character believed to be profane can later be shown to be something else* |
| 6.22 | A wand user and a tome user have different combat options with the same spells | test: `magic/magic.test.ts` › *a wand user and a tome user have different combat options…* (new) |
| 6.23 | After continuing past a win, death keeps the win; Legacy is awarded once | test: succession › *continuing past a win and then dying keeps the win and awards Legacy once* |
| 6.23 | A successor keeps their own identity and part of the advantages | test: succession › *a successor keeps their own identity and only part of the advantages* |
| 6.24 | A discovery in one life adds content to a later world | test: `core/__tests__/meta.test.ts` › *a discovery chain advances one step per life…*; `lore/meta.test.ts` › *a hidden dungeon found in a past life is easier to find…* |
| 6.24 | Hidden achievements stay hidden | test: meta › *hidden achievements stay hidden until earned* (new) |
| 6.24 | No unlock is granted twice | test: meta › *an accomplishment grants its unlock once…* |
| 6.25 | Arena tests pass after the calendar and item changes | test: `arena/arena.test.ts` (all pass) |
| 6.26 | Every new system usable from the UI on a phone | manual: Playwright pass on an iPhone 13 viewport (see below) |

## Phases

| Phase | Criterion | Covered by |
|---|---|---|
| 0 | Tests pass, build succeeds, fixtures and baseline committed | the CI scripts (typecheck, test, build). Real v2 fixture saves were committed in Phase 13 (`core/__tests__/saves/`) |
| 1 | A full adult life on the new calendar, no time skipped or repeated | test: foundations (calendar); `core/__tests__/playthrough.test.ts`; simulator whole lives |
| 1 | World actions refused in a dungeon, including by direct call | see 6.14 |
| 1 | Every v2 fixture loads with its inventory, gear, potions and progress intact | test: `core/__tests__/fixtures.test.ts` (new): 12 real v2 saves from the original game load, keep every item and rank, and the live ones play on |
| 2 | Birth to age 10 with meaningful choices; families differ; trigger-age distribution | see 6.5, 6.4, 6.2 |
| 3 | Ordinary talent reaches high rank, slower than Gifted; no rank by XP alone | see 6.4, 6.7 |
| 4 | Enter at 16, take a break, graduate near 20 with a rank that matters; faculty quality shows | see 6.9 |
| 5 | A non-combat character reaches C rank; rivals appear and progress | see 6.11 |
| 6 | No beast needs food; two species progress differently | see 6.12 |
| 7 | Items sellable; uniques don't duplicate and move; builds use lower-stat items; journals show only known recipes | see 6.15, 6.16 |
| 8 | Folktale to technique; reloading can't change loot; hidden dungeons rare | see 6.13, 6.14 |
| 9 | An owned academy or smithy responds to the owner; unattended businesses earn less | see 6.10, 6.18 |
| 10 | A past-life hybrid grants nothing until earned; a mistaken classification can be revealed | see 6.8, 6.21 |
| 11 | Continue past a win, die: the win is kept and Legacy awarded once; a successor runs the academy | see 6.23, 6.10 |
| 12 | One life's discovery adds content to a later life; no unlock granted twice | see 6.24 |

## Manual check: phone UI (Phase 13)

- **Setup:** `vite preview` of the production build, Playwright with the iPhone 13 profile, loaded with three real fixture saves (wizard early, swordsman mid-delve, blacksmith early).
- **Screens visited:** title, creation, the Legacy tabs (Unlocks, Achievements, Chronicle), the play screen, open event or room modals, and every character-sheet tab (Self, Skills, Items, Journals, Marks, Business, Gear, People, Standing). 37 screens in all.
- **Checked on each screen:**
  - no horizontal overflow outside the scrolling tab rows
  - no button under 28 px tall
  - no page errors
- **Result:** all clean.
- **Defect found and fixed:** time costs of minute-based actions showed as fractional slots ("0.000925… slots"); they now read "30 min", "2 h" and so on.
