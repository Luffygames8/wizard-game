# Phase 8 report: ancient history, exploration and dungeons

## Done
- **New content types** (zod-validated):
  - `historicalFigure`: 6 figures, each with identity, powers, significance and the power ceiling they set. One of them, Aldric, is a myth.
  - `ancientSystem`: 5 lost systems (magic, bonding, alchemy, smithing, martial), each with its own philosophy and the modern foundation it needs.
  - `folktale`: 7 tales. 3 are true, 2 exaggerated and 2 false. Each has investigation steps from place to place, with a check and a clue at each step.
  - `ancientCombination`: 6 techniques, each joining an ancient system to something the character already knows.
- **New `lore` system**:
  - `hear_folktales` in towns and cities. Most evenings give nothing; a town gives at most one new tale a year. Which true tales are still told is seeded per life.
  - `investigate_folktale` follows the trail. Each failed try makes the next easier, and exploration and research ranks help. The last step, at the site itself, is harder.
  - True and exaggerated tales reveal a hidden site and recover an ancient system. False tales end with the truth instead.
  - `combine_ancient` turns recovered knowledge plus modern knowledge into a new combat technique.
- **Mechanics no parent has**: the combat engine now supports `mech:*` tags on attacks:
  - drain: heals for half the damage
  - pierce: ignores defence
  - echo: strikes a second time for half
  - bind: holds the enemy for a round
  - surge: the attack bonus carries over
  - ward: leaves a shield behind the blow

  No ordinary spell or technique has one.
- **Hidden dungeons**: 5 new ones (lair, hidden, ancient, mythical) with new bosses and first-clear rewards.
  - A folktale leads to each.
  - Exploring the right place can also find one unaided, rarely. Exploration rank helps; some need winter.
- **Dungeon categories and reset models**: every dungeon now has a `category` and a `reset`.
  - repeatable: gains a seeded extra modifier on each return
  - seasonal: refills each year
  - once: cannot be re-entered after its clear
  - `firstClear` rewards are granted once only.
- **Reload-proof delves**: every loot roll inside a delve is keyed to its room and the dungeon's reset period, rolled from the save seed and claimed once. That covers the extra-roll chance and the "picked over" chance too. Reloading, detours or burning other rolls change nothing, and a cleared chest in a once-only dungeon stays empty.
- **Dungeon mode**: already enforced in the core since Phase 1. Tests now cover travel, town, folklore, academy, explore and rest being refused inside a delve.
- **UI**:
  - A dedicated, themed dungeon screen replaces the world tabs during a delve. It shows the description, category, floor and room map, conditions, supplies, carried loot, party and reset rule.
  - The Journals tab gains tales, ancient knowledge and techniques.
- **Save version 8**: the v7→v8 migration puts an active delve back in dungeon mode with per-room loot keys, and starts an empty lore state.
- **Bots**:
  - New `taleMove`: follows a tale whose next step is within 2 steps, with cool-downs.
  - New scoring: hearing tales and combining knowledge.
  - New candidate generators.
  - The simulator now records hidden dungeons found, tales, knowledge and combinations.

## Tests
- New `src/systems/lore/lore.test.ts` (9 tests):
  - a folktale leads to a site, knowledge and a new technique
  - the combination's mechanic is absent from all ordinary options, and drain works in the engine
  - false and exaggerated tales
  - tales are heard only once
  - hidden dungeons are off the map and rare to find unaided
  - dungeon mode refuses world actions by direct call
  - reloading can't change loot, and a once-only chest stays emptied after leaving
  - a once-only dungeon is sealed after its clear, and a repeatable lair changes on return
  - an active delve resumes from a v7 save in dungeon mode
- Version assertions in `foundations.test.ts`, `adventurers.test.ts` and `items.test.ts` were updated from 7 to 8. No behaviour tests were removed.
- Result: 493 tests pass; typecheck and build are clean.

## Simulator
- **Hidden dungeons found** (16 runs each for wizard, beast tamer, blacksmith, alchemist and swordsman): 14 of 80 lives, about 18%. Before tuning, every life found one.
- **CLI, 12 runs, all meta:**

| Bot | Win rate | Phase 7 | Crashes |
|---|---|---|---|
| Wizard | 25% | 33% | 0 |
| Beast Tamer | 75% | 83% | 0 |
| Blacksmith | 92% | 92% | 0 |

  The wizard had more deaths this time, possibly from following trails into wild places. This is within the confidence band, but it should be watched in balancing.
- The swordsman bot never listens to tales, because its class config doesn't use the shared institutions scoring. That is left for the bot pass in balancing.
