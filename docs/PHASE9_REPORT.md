# Phase 9 report: world, economy and institutions

## Done
- **Merchants** (new content type `merchant`): 21 named merchants of the 9 roadmap types, in the towns, cities and both capitals.
  - Each has a level and a finite stock that refills every few seasons.
  - Two travelling merchants walk routes, one stop per season.
  - Small towns carry regional goods the capitals don't stock (for example, Coralreach's tide nacre and brinesteel).
  - New actions: `merchant_buy` and `sell_to_merchant`.
  - What a merchant pays depends on their type: a bookshop pays far more for a book than a general store. Named merchants also feed the Phase 7 specialty offers.
- **Businesses** (new `business` system and `businessType` content): 7 types.
  - Apothecary and private academy (legacy), smithy, bookshop, general store, research establishment and specialised workshop.
  - Season income = base × local demand × quality × reputation × staff × upgrades × pricing × owner involvement. Costs = upkeep plus wages.
  - Unattended businesses earn 55%. Their quality slides towards what their staff can hold up, and they close after a year of unpaid costs.
  - Owner decisions:
    - `manage_business`: quality, customers or staff, driven by the owner's skill
    - `hire_staff`, `train_staff`, `upgrade_business`, `close_business`
    - `set_prices`: low prices build reputation; high prices pay only on good quality
  - `buy_academy` buys a private academy, with its teachers, at any place with an academy. It becomes the lineage institution.
  - The apothecary's walk-in trade is now scaled by how well it is run as a business.
- **NPC careers**: important NPCs are simulated every season, others once a year. They change jobs, open rival businesses (which cut local demand), join factions, become mentors, become rivals and retire. Aging and death were already in place from Phase 2.
- **Monster ecology**:
  - Enemies have habitats (from their family and element, or given), a behaviour, and rare variants (4 to start).
  - Dungeon enemies are now picked by habitat as well as level: natives are 4× likelier, outsiders 0.25×, variants rare.
- **Capitals**: 8 local events for Aetherfall and Anvilspire. Both have 3 or 4 merchants and are on ordinary routes.
- **UI**: a new Business tab shows owned businesses with their forecast, staff and improvements, plus the merchants trading here.
- **Save version 9**: the v8→v9 migration turns the old apothecary and founded institution into business records. A sync step keeps those records in step afterwards.
- **Bots**:
  - Found a business when they have money to spare, manage it when there, hire and upgrade.
  - Make a capital trip every 16 seasons or so.
  - The simulator now records businesses and capital visits.

## Tests
- New `src/systems/business/business.test.ts` (11 tests):
  - managed businesses earn more than unattended ones
  - staff quality, upgrades and pricing change output
  - a bought academy responds to its owner and slips when left alone
  - NPC rivals cut demand
  - the v8 save conversion
  - a specialist town stocks what neither capital does
  - offers differ by merchant type
  - stock is finite and refills; travelling merchants move
  - both capitals are reachable and have their own events and merchants
  - habitat weighting and rare variants
  - NPC career changes
- Version assertions were updated from 8 to 9. No behaviour tests were removed.
- Result: 504 tests pass; typecheck and build are clean; content validates with 0 issues.

## Simulator
**16 runs, all meta:**

| Bot | Wins | Lives with a business | Lives visiting a capital |
|---|---|---|---|
| Wizard | 5/16 | 3 | 16 |
| Swordsman | 13/16 | 15 | 2 |
| Beast Tamer | 12/16 | 2 | 10 |
| Blacksmith | 12/16 | 9 | 13 |
| Alchemist | 5/16 | 12 | 4 |

**CLI, 12 runs:**

| Bot | Win rate | Crashes |
|---|---|---|
| Wizard | 33% | 0 |
| Beast Tamer | 75% | 0 |
| Blacksmith | 92% | 0 |

The swordsman's win rate rose with businesses, from 9/16 in Phase 8 to 13/16. Business income should be checked in the balancing phase.
