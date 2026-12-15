# Phase 7 report: items, uniques, trade and knowledge

## Done
- **Rarities**: `mythical` and `one_of_a_kind` added.
- **Equipment slots**: weapon, off-hand/shield, head, body, hands, feet, cloak, two accessories, barding.
  - Two-handed weapons (greatsword, bow, staff, hammer) empty the off-hand.
  - Items can require attributes.
  - Wands (+1 speed) and tomes (−1 speed) are focus weapons.
- **Item modifiers and sets**: weapons and armour carry `mods`. New `itemSet` content (scholar, duelist, warden) gives bonuses by piece count. Lower-stat gear can suit a build (for example, the Scribe's Circlet has 0 defence but gives +15% magic XP).
- **New content**: 8 focus weapons, 14 slot armour pieces, 2 lost spells and 8 tomes.
- **Blueprints**: smiths forge only patterns they know. Common patterns are always known; others come from study, tomes, pattern study (`smith_study_pattern`) or `learnBlueprint`. The smithing journal never shows an unknown pattern.
- **Lost spells**: a rank alone never makes them usable; a tome, mentor or ruin must grant them.
- **Tomes**: `study_tome` takes the book's days and needs an intellect or willpower check. Each failed try lowers the difficulty, and so does rank in the book's subject. The book is kept, and what it teaches stays hidden until it is studied.
- **Loot**:
  - Unique entries leave the pool once claimed.
  - Saved tables and sources roll once, from the save seed, so reloading doesn't reroll them.
  - Pity counters, quantities and conditions.
  - Tomes and gear added to tiers t2 to t5.
- **Trade** (new `trade` system):
  - Merchant specialty, demand and reputation set the offer.
  - New actions: `haggle_sale`, `donate_item` (with collection bonuses) and `buy_book`.
  - Item reactions and famous items give fame.
- **UI**: new Items tab (every item, with full detail where known) and Journals tab (recipes, patterns, lost spells, books studied).
- **Save**: version 7. The v6→v7 migration grants the patterns a smith's rank allows, plus the patterns of gear they own.
- **Bots**: score `study_tome`, `smith_study_pattern` and `buy_book`. The candidate generators were updated.

## Tests
- New `src/systems/trade/items.test.ts` (8 tests):
  - selling a unique keeps its history
  - a unique can't drop twice
  - lower-stat build gear
  - slots and two-handed weapons
  - set bonuses
  - journal visibility
  - lost spell through a tome
  - v6→v7 migration
- Replacement (roadmap rule): the smithing anti-grind test now learns the `mw_sword` blueprint before forging masterwork, because the specification removes forging unknown patterns.
- Result: 484 tests pass; typecheck and build are clean.

## Simulator (12 runs, all meta)
| Bot | Win rate | Crashes |
|---|---|---|
| Wizard | 33% | 0 |
| Beast Tamer | 83% | 0 |
| Blacksmith | 92% | 0 |

Blacksmith balance should be reviewed in the balancing phase.
