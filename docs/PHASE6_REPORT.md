# Phase 6: Beasts and bonding

What the roadmap asked for, and what is in the code.

## No beast needs food (owner decision)
- Removed: the `food` cost from every beast in data and schema, the "Feed your beasts" action, hunger, hunger-driven loyalty loss, fleeing and turning feral from starvation, and the food bill on a season with your beasts.
- Kept: loyalty (lowered by injury), injury recovery, the party cap, illegal beasts, evolution, taming, eggs, breeding, keystones, primordial quests.
- Beast food items remain as taming bait.

## Bonding grows from shared experience (`bonding.ts`)
- Six kinds of experience:
  - **combat:** winning a fight together
  - **habitat:** exploring or scouting in the beast's home regions
  - **element:** sharing its element, where that element runs strong or through your own magic of it (new action *Share an elemental experience*)
  - **trust:** quiet time together (*Spend time with a beast*, formerly *Train*)
  - **ritual:** a rite of its kind at the right season and place (new action *Keep a beast's rite*)
  - **travel:** the road together
- Each kind counts a limited number of times per beast per season.
- **Generic bond points alone stop at bond 2.** Each later step needs the species' own experiences, defined in data (`Beast.bonding`) or derived from the beast's nature:
  - ritual for keystones and legendary beasts
  - habitat for scouts, flyers and swimmers
  - element for spirit, mind, light and void beasts
  - combat for strong attackers
  - trust otherwise
- Explicit paths in data:
  - Ash Hound: combat
  - Meadow Hawk: habitat
  - River Otter: trust
  - Ember Salamander: element
  - Moon Moth: an autumn rite plus trust
  - Silverhorn: a spring rite in Sylvara plus habitat
- Liked experiences grow the bond 1.5× faster.

## Individuals
- **Personality** (playful, proud, timid, fierce, curious, loyal, aloof) adds one liked experience.
- **Elemental affinities** come from the species' element plus the region the beast came from. Two River Otters, one from the Tidelands and one from the Ironpeaks, differ (tested). Affinity strengthens elemental experiences.
- **Rare variants:** about 3% of beasts are Albino, Storm-touched or Elder, with stronger stats.
- **Race compatibility:** elves, dwarves, orcs, halflings, beastfolk, dragonkin and revenants bond 1.2× faster with beasts of certain elements.

## What bond levels unlock
- Bond 1 fights beside you; 2 passive gifts and travel; 3 scouting and exploring; 4 communication and combination attacks; 5 support.
- Communication is a new action at bond 4, *Listen to a beast*: once a season it reveals a hidden way nearby or teaches you about the land.
- The character sheet shows each beast's personality, origin, affinities, what its bond level gives, and what the next level needs.

## Saves
- Save version 6. Hunger and the hand-feeding turn are dropped. Bond levels and points are kept, and beasts past bond 2 are credited with the experiences their level now needs, so no companion is set back.

## Replaced tests (behaviour the roadmap removes)
- `upkeep › starving beasts lose loyalty and leave; food is paid from gold` and `upkeep › feeding by hand replaces the food bill once per season` are replaced by:
  - `no beast ever needs food: a penniless keeper keeps every beast, loyal and unharmed`
  - `there is no feeding action`
- Three tests that raised bond past 2 with generic points now give the beast shared experiences first; their assertions are unchanged.
- The training cap test also allows one trust experience a season.

## Checks
- 476 tests pass, including 8 new ones in `bonding.test.ts`: no food, two species reaching bond 3 by different experiences, affinities by habitat, rites and elements, race compatibility, variants, communication, migration. Typecheck and build are clean.
- Simulator, 12 runs each:
  - Wizard bot: 25% wins, no crashes.
  - Beast Tamer bot: 75% wins, no crashes.
- The bot now uses elemental experiences, rites and communication instead of feeding.

## Not done yet
- Combination attacks and support at bonds 4 and 5 are labels only; combat doesn't use them yet.
- Mythical-beast generation (beyond rare variants) and wild beasts with individual personalities before taming.
