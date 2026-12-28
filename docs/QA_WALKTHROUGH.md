# First-time-player walkthrough: the ten worst problems

**How this was tested.** An **emulated browser, not a phone**: Chromium with Playwright's iPhone 13 profile and touch, portrait 390x664,
with key screens repeated in landscape 664x390. Production build of `claude/quality-assurance` at `afeb8d4`, New life from the title screen
with `?test=1`, visible controls only. Snapshots were read to steer the D-pad, never to act. Four lives were started; two were taken past 16
in full (a third to 16 for one check). While letting childhood pass, the first choice on each card was taken. Not covered: academy
applications, combat (one road ambush was paid off), buying, saves, Legacy. The town was still drawn with placeholder tiles; the
artwork integrated at `440c5d1` came later, so re-judge the look (4, 10) against it.

**Kind** says whether it is a **Defect** (something is broken) or a **Judgment** (works as built, plays badly). Order is worst first.

## 1. "Talk" says nothing to your parent and classmates on the first evening
- **Kind:** Defect. **Lane:** systems/UI first, world for the missing lines.
- **Cause (read in the code):** the engine does answer "... has nothing new to say" (`src/systems/spatial/actions.ts`), but
  `perform` in `src/ui/game/Play.tsx` only writes a successful action's message to the log and never shows it.
- **Saw:** the panel offers "Talk". Tapping it closes the panel. No words, no message, no time passes; only the "A: talk to ..." prompt returns.
- **Steps:** New life. Face one of the five figures standing in the square, A, Talk. Tried on the parent (two lives) and four classmates.
  Old Bramble, Odo and the Reeve answer, but a second Talk with Bramble is silent too.
- **Why it matters:** the first thing a newcomer does is talk to people. Five silent people read as a broken game.

![Talk does nothing](QA_01-talk-says-nothing.png)

## 2. Walking out of town drops you into a different, text-only game
- **Kind:** Defect in experience (perhaps a known gap: no map exists there). **Lane:** systems/UI; world for the missing places.
- **Saw:** the pixel world is replaced by stat bars, "Fame 4 / Infamy 0" chips and long action lists. During a road event about 100 actions
  show greyed "Finish the current event first", including Childhood, Hire faculty, Dungeon and Victory, for a 16-year-old.
- **Steps:** at 16, walk to the east end of the main road, then "Travel 6 days". Seen on two journeys. Travelling back restores the map.
- **Why it matters:** the road is the most obvious invitation to explore, and taking it looks like leaving the game for a debug tool.

![Aldermere](QA_03-road-text-shell.png)

## 3. The awakening, the big moment, is a toast that vanishes
- **Kind:** Judgment (the toast); Defect (developer notes shown to players). **Lane:** world for the scene, renderer/art for the sight,
  systems/UI for the Awakening screen.
- **Saw:** the screen dims, two small toasts appear and are gone within 8 seconds. No one speaks, nothing happens to anyone. "Go home and
  sleep" then gives morning with no text. Start > Awakening reads "talents (provisional) ... still being designed and may change" and
  "Not yet in the game ... are not implemented yet".
- **Steps:** New life > Start > "Wait until the awakening". Both orientations.
- **Why it matters:** the game builds its whole first evening toward this, and the payoff is missed by anyone who looks away.

![Toast](QA_04-awakening-toast.png) ![Developer notes](QA_05-awakening-dev-notes.png)

## 4. No opening: who am I, what is tonight, what do I do?
- **Kind:** Judgment. **Lane:** world (opening scene), systems/UI (onboarding); art for telling places apart.
- **Saw:** "Begin this life" lands on a street beside silent figures. The only guidance is a collapsed "Hint: Getting about" about controls.
  Nothing on screen mentions the awakening; the first menu row, "Wait until the awakening", skips the whole evening. Inn, school and homes
  look alike with no names, and the notice board is drawn like the shop stall.
- **Steps:** New life; look at the first screen.
- **Why it matters:** there is no hook, and the likeliest first tap skips the evening a player should be exploring.

![First screen](QA_06-first-screen.png)

## 5. Ages 10 to 16 are a stack of pop-up cards
- **Kind:** Judgment. **Lane:** coordinator (pacing, routine), world (content and variety).
- **Saw:** Plan your time offers only "Lessons" or "Free". With "Until something happens" it took about 40 cards and about 120 taps to reach 16,
  never needing to walk anywhere. "The examiners have come" appeared six times, ages 10 to 15. The teacher was still "Bond: Stranger" after
  six years of daily lessons. Two lives saw nearly the same cards.
- **Steps:** after the awakening, Start > Plan your time > For: "Until something happens" > Let the time pass; answer, then repeat.
- **Why it matters:** single cards are charming; in a row with no change to the town or the child they become tapping to get it over with.

## 6. The first mystery is forgotten by everything except the teacher
- **Kind:** Defect. **Lane:** coordinator (tracking and routine), systems/UI (journal).
- **Saw:** after "Yes, I would like to" about the orchard road, the Journal says "Nothing is under way". "Time stops passing the moment
  something needs you" never stops for it: two routine childhoods reached 16 without it. It does resume if you happen to talk to the teacher
  in person ("I have not forgotten ... orchard road").
- **Steps:** talk to the teacher the morning after, take a lesson at the middle seat, say yes, open Start > Journal.
- **Why it matters:** it is the one thing that pulls a player to explore, and it silently drops out of sight.

![Journal after accepting](QA_08-journal-empty.png)

## 7. Adult life opens with nothing to do and no acknowledgement
- **Kind:** Judgment. **Lane:** world (activities, goals), coordinator, systems/UI (feedback).
- **Saw:** choosing a calling says only "Might fell by 2. (and 4 more in Records)" (another life: "Might rose by 4"). "Let the season pass"
  shows no summary; it is just suddenly night. The menu offers academy, calling, Rest, season; the Journal is empty. The child and the
  grown wizard look the same on the map.
- **Steps:** reach 16, Start > Take up a calling > any; then Start > Let the season pass.
- **Why it matters:** the reward for growing up is a stat notice. A newcomer has no next goal.

![Adult menu](QA_10-adult-menu.png)

## 8. Grown people still say childhood lines
- **Kind:** Defect. **Lane:** world (scene expiry).
- **Saw:** at 16 the parent opens "By the fire of morning ... I saw it take you in the square. How do you feel?", six years late. Seen once
  each: a classmate says "You said you told the teacher yourself", and Old Bramble repeats his age-10 scene word for word, still "Stranger".
- **Steps:** never talk to the parent the morning after; reach 16; talk to them. Reproduced in two lives.
- **Why it matters:** it shows that nobody noticed six years go by.

![Stale scene at 16](QA_09-stale-scene-at-16.png)

## 9. The Talk menu is mostly greyed money rows and database labels
- **Kind:** Defect (labels), Judgment (clutter). **Lane:** systems/UI; coordinator for which actions a child sees.
- **Saw:** under "Talk": "Zug Ashborn (your parent) (Friend, noble): 15 gold", again for 50, each "Children cannot do that yet". The header
  says "Classmate" while the rows say "(Stranger, healer)" about a ten-year-old. At 16 a parent has five or more of these long rows.
- **Steps:** A on any person.
- **Why it matters:** every meeting starts with a wall of refusals instead of a person.

![Talk menu](QA_02-talk-menu.png)

## 10. Conversations blank out the world
- **Kind:** Likely defect (layout). **Lane:** systems/UI; art for portraits.
- **Saw:** a scene draws an empty parchment panel over the whole screen with the text box only at the bottom, so the speaker and town
  disappear. The "portrait" is a single letter. In landscape the smaller Talk menu also covers both you and the person.
- **Steps:** Talk to Old Bramble on the green, or reach any story card. Seen on many cards.
- **Why it matters:** it cuts the player off from the place they are meant to be getting to know.

![Sixteen](QA_07-sixteen.png) ![Landscape talk menu](QA_11-landscape-talk-covers.png)

## What worked
Controls responded reliably to touch, and no page errors were logged when checked. The orchard's steps and forked rock are good small
discoveries, and the teacher's and childhood cards are well written. The problem is mostly that the town rarely answers back.
