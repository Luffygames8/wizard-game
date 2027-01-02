# Millbrook on foot: activities and discoveries (world thread)

Authorised by the owner on 2026-12-28 (parallel development, gameplay quality). Code: `src/systems/outings`, scenes: `src/data/outings`.

## Acceptance criteria
1. At ten and at sixteen or older there are several different things to do by walking: carry, gather, follow tracks, solve, watch.
2. Each gives something that matters later: friendship, a keepsake scene, money, herbs, or a lasting record of a choice.
3. Nothing expires. Being late never removes content. There are no countdowns and no daily chores.
4. Nothing can be farmed: a repeatable job pays at most once a season and only after being walked; one-off finds pay once per life.
5. Some places hold something different at another hour or after something has changed.
6. Old saves load, never start inside a wall or shut in, and gain nothing retroactively. Save version stays 13.

## The set
| Outing | How it is found | Repeats | Gives |
|---|---|---|---|
| Odo's rounds | ask Odo | once a season, three recipients in turn | 1 gold (child) or 4; first time: friendship with Odo and a clue to the stones |
| Wren's basket | ask Wren | once a season, three herbs in three places | friendship; silverleaf when grown; first time a healing draught |
| The kid with one white ear | ask Bramble; then follow the tracks or look for her directly | once; a visit per season if she was coaxed | friendship; how she was brought home is remembered |
| The millers' stones | four stones and a tree, any order | once | a hidden tally box: give to Odo or the Reeve, or (grown) keep the silver, and may own up to Odo later |
| Who else lives here | heron at dawn, frogs at dusk, fireflies at night | once | something to tell Bramble |

## Townspeople's own stories
Each of Odo, Wren, Bramble and the Reeve has one: ask (after the hero has done them a turn), go and see (some only at dawn or after dark), come back and choose how to tell it.
Each pays once a life: a keepsake to wear, friendship, experience and new things that person says. None can be reached by passing time.
Helping someone also opens a grown-up line from them at sixteen and older.

Experience comes only from one-off moments. Repeatable goodwill stops at 60, like other routine friendship.

## At sixteen and older
- **Later chapters:** each childhood story, once finished (at any age), leads to a second one that opens according to how the first ended. Once a life.
- **Town work:** the Reeve has six errands, one a season in turn, 8 gold each. An errand taken on never expires.
- **A find for the calling:** after one piece of town work, each calling (and none) has one two-place discovery with something to wear. Once a life.

## Skills from town
Grown New Life characters only. Numbers are in `src/systems/outings/practice.ts`.
Rounds train exploration, Wren's basket alchemy, Burdock visits bond, and each town errand its own craft (martial, bond, smithing, alchemy, exploration),
with their own limit of 30 a discipline a season on top of study. Stories, the box, the sightings, later chapters and the calling's find teach once;
chapters and finds count as a deed only for an early rank. A lesson that cannot be taken in because a rank is waiting on proof is kept and paid later.

## The east road
The town's east gate now leads onto a walked stretch of the Aldermere road; the road on to Aldermere starts at its far end.
Three milestones lead to a box at the waystation (once, with boots to wear); a broken cart can be mended (once), after which something is left
at the waystation each season; a stone can be added at the lookout. Open at both ages, nothing expires. Missing artwork: milestones, a handcart,
a ruined waystation and hearth, a cairn (they are drawn as plain rocks, walls or ground today).

## The den under the willow
New Life only. A childhood friendship in six chapters at a hollow over the bridge, opening at ages 10, 11, 12, 13, 14 and 16, each only by going there
(one needs sacking from Odo, one is at the old beech). Choices: what the den is for, whether a smaller child is let in, what is saved from the flood
(which becomes the keepsake) and what happens to the den at sixteen. An age opens a chapter and never closes one. Missing artwork: the den and willow roots.

## Grown-up pursuits have places
From sixteen, the actions that had nowhere to happen are offered in town: the old practice post (martial), Wren's drying table (alchemy), the telling
log by the inn (local tales) the millwright's bench (smithing trade) and Wren's stores (buying and selling goods). Costs, odds and pay are the engine's, unchanged; a child only reads a line there.

## Millbrook remembers
What has been done for the town earns a word from someone, and each word changes something that lasts: Odo's price (lost if the millers' silver was
quietly kept), better selling through Henna once the cart is mended, a free bed at the inn from the Reeve, a draught from Wren and work with Bramble's
goats each season. Four of the five earn a place among the town's own and a token. Magic and beasts also have grown-up spots (ward stones, back pen).

## The night the wheel ran backwards
From sixteen. Odo's wheel turns backwards at night; watching it after dark opens a way in by what the hero can do (magic, arms, beasts, or asking
around), two outings on that trail, a choice at the sill (shut the keeper in, or let it have the deep pool), and a report to Odo. It ends with a
keepsake for the way taken, an early deed in that discipline, and either better pay on Odo's rounds or a pearl in the shallows each season.

## This season in Millbrook
Once the town knows the hero, one person each season has a small job (twelve in all, three to a season, turning over three years). Seen to at a spot,
for coin (half as much again from someone whose regard you hold) or for goodwill; grown characters also get a little practice. One a season at most,
one taken on waits, and eight different ones make the Millbrook Almanac.

## Interface
`opportunities(s)` in `src/systems/outings` lists only what the hero has come across (`types.ts`).

## Not done yet
Repeat jobs rotate recipient and herb but reuse their lines. A successor can find the box again: carrying it over needs a change in the succession system (coordinator's file).
No new indoor places. Practice in a childhood interest is not tied to these (it would need the childhood system). Sightings and stones have no drawn markers until art provides them.

## Old ties (childhood remembered after sixteen)
What is done about town before sixteen is noted (`s.sys.outings.young`, additive; older child saves pick it up at their next outing step). After sixteen each noted deed opens one return, once: Odo (wheel story), Wren (night flower), Hollis (boundary story; millers' tallies), Bramble (the lost kid), and at eighteen the den classmate's crate venture, which can pay a share each season. Each offers a choice between two rewards. A childhood that was planned loses nothing; it simply has no such returns.

## The mill race
One short outing, once a life, for any age, from the fifth day after the first morning (or once the hero has done the town any turn). Ask Odo, look from the mill wall, decide: a holt by the pool, carry them to the willow, or have Odo clear the race. The first two bring Wren down to watch at dusk (17:00 to 21:00); the next season there is a return visit (or, after clearing, the rats). `Opportunity.lead` carries one line only while the next step can really be taken, for the after-planning prompt. No rounds, and no XP beyond a token.

A finished seasonal job shows a neutral waiting row with no person, so the season turning cannot name the next job early.

## East road carter and the den's little one
Both follow the mill race shape: a choice, something to see, a return later. After the cart is mended Henna asks what the road should be to her (make the waystation a halt, carry Millbrook's goods, or take the fee); she is seen there by day if she stops, and a season later there is a payoff at the waystation (a carter gone quiet can be asked back). If the little one was let into the den they can be seen by it in the afternoon once it is handed on, and two seasons later have a trouble of their own (help, or let them find out). While Wren watches the otters she can be asked about them, with a line for each season. `WorldView.scenery` carries the art keys holt, slide, den_flag, waystation_camp and waystation_crates.

## What comes of things
Choices lead on. One situation is in front of the hero at a time and at most one new one arises per season; each happens once and nothing expires. Which arise depends on what was done: the otters (three different troubles, then high water), a carter who stops plus otters (a buyer from downriver), the den's little one plus the carter (a wish to travel, then a letter), and a few seasons of town jobs (two households). Some choices show only to a character with that strength (arcane, arms, beasts, or town knowledge). Table: `src/data/outings/after.table.ts`; rules: `src/systems/outings/after.ts`.

## Matters that come back

Twelve things that happen in Millbrook, three times each, seasons apart (`src/data/outings/sit.table.ts`, `src/systems/outings/sit.ts`). A later telling
and its open answers depend on the earlier one, on whether the hero is a child or grown, on their calling and on older outings. One matter is in front at
a time, chosen as the season turns from its own seeded stream; left for three seasons it steps back so another can come forward, and returns later unchanged ("Not today" costs nothing). An apprentice who takes over hears each ending as the predecessor's deed and is not told that story again, and pays no character experience. The third
answer leaves a line that a townsperson says afterwards. A hero who never touched an outing gets nothing made for them. State: `s.sys.outings.sit`
(additive; save version unchanged). Measured headlessly, a hero who answers each one gets a new scene in 30 of 40 seasons from age 10 and never waits
more than one season; six of the 36 tellings remain after ten years. Finite by design: the twelve threads do not repeat. Not included: anything about the
antagonist organisation (its first local piece is described below).

## A careful hand (first local piece of the antagonist organisation, DJ 2027-01-02)
A courteous clerk at the east-road waystation pays small debts in exchange for notes about children. New Life, age 11 and up. Quiet until looked into;
nothing is timed. Any three of five clues (milestone, west stone, lookout, miller, gardener) bring him; up to four ways to look closer; five ways to
settle it (read aloud, ask each child first, help place one, talk him round, change the page). One matter a year later; one thread to Aldermere's
letter-office. The town keeps what was done (`org:*`); a successor hears it without credit. Deliberately open for creative review: the organisation's
name, leader, creed and ending. Code: `src/systems/outings/thread.ts`, `src/data/outings/thread.*.ts`.

## Evenings at the inn
New Life, age 11 and up. One of eight travellers lodges each season, in from five in the evening. Each has one trouble with two or three answers (some only
for a hero with that gift), and passes through once more, at least six seasons later, with what came of it. Going round is fixed by the seed, and one not
yet met comes again, so staying away loses nothing. Finite: sixteen evenings. Code: `src/systems/outings/inn.ts`, `src/data/outings/inn.*.ts`.

## What training lets you notice
New Life, grown. Five trails (ward ring, old watch, river keeper, millwright, physic garden) of three finds each. A find shows only at rank 1, 2 then 3
in that discipline and after the one before, at a fixed place, so training done elsewhere is a reason to walk the town again. Practice each time, something
kept at the end. No expiry, no chance. Code: `src/systems/outings/eye.ts`, `src/data/outings/eye.*.ts`.

## The one who stays behind
New Life, grown. One of six children is still in the schoolroom each season from three to seven. Up to three afternoons each: show a little of a
discipline the hero has, or only listen. What they were shown most sets who they grow into; seven years later they visit grown and bring something,
and a successor meets them too. Nothing is graded or missed. Code: `src/systems/outings/school.ts`, `src/data/outings/school.*.ts`.

## What the four remember
New Life. After something real (a work built, the clerk settled, a pupil's path, an evening at the inn, a finished trail) the one it concerns has one
remark to make about it, once. Code: `src/systems/outings/remarks.ts`, `src/data/outings/remarks.*.ts`.

## Yearly town customs

Each of the twelve matters, once finished, leaves one occasion a year in its season (`src/data/outings/custom.table.ts` and `custom.more.ts`,
`src/systems/outings/custom.ts`). The first telling follows how the matter ended, the next three what was chosen the year before; the fifth to seventh
times have their own words, after which it asks once whether to hand the custom on: handed on it asks no more, kept it comes round as before. At most one custom is in front in a season, the turn drawn afresh each year, so
several never pile up. It comes every year for four times, then every third. Goodwill only (no gold or goods); a missed year loses nothing. An apprentice
who takes over finds them still observed, credited to the one before. State: `s.sys.outings.custom` (additive).

## People a matter leaves in town

After some endings someone stays (`src/data/outings/folk.table.ts`, `src/systems/outings/folk.ts`): Nan dyeing by the willows, Joss at the mill, Aldous
with an honest stall, Hazel by the orchard wall. They stand there by day, talk by season and by how it ended, and two seasons on ask one thing whose answer
changes what they say and who warms to you. Their lines credit nobody, so an apprentice hears the same. Every ending also sets `scenery:end_<thread>_<ending>`
for the artwork, and has a player-facing sentence in `src/data/outings/outcomes.ts`. Every custom's choices now earn a particular person's goodwill and a line.
State is flags only; no save change.

Each of the four then has something to teach a grown hero (`lessons.table.ts`): three lessons, seasons apart, with two ways offered and the other closed
once one is taken. Lessons give practice in a discipline (opening lives), once each, and goodwill; no gold, goods or price changes. A diary row leads to
whoever is waiting. State: `s.sys.outings.train`, which an apprentice does not inherit.

## Later-life matters (`src/data/outings/sit.later.ts`)
Five three-part matters on the same engine, each opening only from something settled before: Nan's red (`folk:nan`), a second mill (`folk:joss`), the Reeve's chair (`folk:hazel`),
a newcomer (any custom handed on) and your apprentice's own method (a living apprentice). First parts wait for age 36, 38, 42, 46 and 50; ten seasons separate the parts.
No rewards beyond regard, no deadline, no save change. A successor hears the endings as the predecessor's doing (D21) and is not offered them again.

## What the seasons leave (`src/data/outings/wild.table.ts`)
Twenty finds, five a season, each at one place, some only at dawn, dusk or night. Found once in a life by going there (New Life heroes only); one missed returns next year.
Each is given to one of two people, who each make something different of it, or kept (more practice). Four given to one person and they show what they have made of them,
once, with something back. A find waits behind anything else at its spot. There is no map marker: the diary says only roughly where.

## Character experience from town (grown New Life)
Testing found that study at the schoolroom desk gave far more character experience than town life. Town now gives it too, only through things limited by a season or by once a life:
rounds and basket 15 each, town work 25, the season's job 20, visits 5, a yearly custom 30 (the handing-on 40), a later matter 30, 30 and 80, a settled person's question 40, a lesson 50,
a find 20 (on top of 30), a shelf 40 (on top of 40). Desk study is unchanged. Testing measures the result.

## Who a child is growing into (`src/data/story/temper.ts`)
Replaces the S5/S8 rule that a warm choice gives +1 closeness and nothing else differs. Every choice in the small and yearly moments leans the child kind, bold, careful or curious;
a warm one brings that person closer (+3) and leaves one mark, any other leaves two. At six marks of a kind a scene follows once: keep a small thing for good, or grow closer to the guardian.
The first year's moments now come at a chance of 0.4 a week (was 0.6). New lives call the household adult "your guardian". Counts are flags; no save change.

Seasonal finds also set `scenery:glint_<mark>` while one is lying there (artwork draws a brief glint).

A child who showed a leaning is asked something of it at fourteen (`temper.later.content.ts`: Wren, Odo, the Reeve or the teacher); saying yes brings that person back at sixteen
with a choice of learning from them or a closer tie (`data/outings/temper.grown.content.ts`). Children may wear what they are given.

## The settled years (`src/data/outings/roles.table.ts`)
For a New Life hero of 33 or more whom the town has reason to know. Cases: a villager brings a matter to decide, every other season, 18 reachable in a life (some follow from an earlier ruling).
Works: five public works (bridge, schoolroom, water, orchard, meeting roof), each planned, built (paid, by hand, or with the neighbours) and opened over separate seasons; what is built sets
`scenery:work_<id>_<plan>` and `outing:work:<id>`, which a successor inherits. Nothing expires; whoever is left brings the matter if the first is gone. Desk study is unchanged.

Bridge day leaves things to see: after the lamps choice, `scenery:custom_bridge_lamps` stays and at dusk there are moths with Wren; after mending the boards, `scenery:bridge_mended` and an old mark to find. Each once.

## How you have treated people
Each of Odo, Wren, Hollis and Bramble can, once, show a grown New Life hero something they keep for those they trust (standing 30 and help actually given), with two different results. Someone wronged (standing -5 or lower, or a deed: signing Sowerby’s paper for Odo and Hollis, telling Wren about Bramble’s eyes for Bramble, flushing the otters or felling the beech for Wren) has it out instead, and Wren and Bramble keep back their draught and goats: amends take a day and clear it; standing by the deed means trust later needs standing 50. Two who have let you in turn out for a public work: half the price or half the hours.

Nan, Joss, Aldous and Hazel each have something for a pupil who saw all three lessons through, different for each way taught, and talk differently to them every winter after. If Reeve Hollis retires (the business rule), the town is told once: she holds the seal because nobody will take it, and what she offers follows your history with her; taking the second chair makes later cases worth a little more.

## Complications in the seasonal jobs
For a grown New Life hero, about every other season one of Odo's rounds, Wren's basket or the Reeve's town work turns up a complication in place of the plain scene (same number of taps, no extra experience). Twelve in all (data/outings/twist.table.ts). Some ways need a skill at rank 1 or help once given; a way that solves it ends it for good, a muddle can recur after two years. Results: coin, draughts, regard, a sighting to look for, or the old mark under the bridge.

## The weighty matters of a long life
From fifty, a New Life hero is brought one at a time, out of sixteen matters, each once and rooted in their history or, for the oldest, their great age; several may not come before a set age so they spread to about two hundred. The next waits five years below 80, nine below 130, sixteen after. Nothing expires and nothing is lost by passing time. data/outings/late.table.ts.
