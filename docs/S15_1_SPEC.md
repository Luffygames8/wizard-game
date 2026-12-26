# S15.1: professional balance and economic accessibility (D47)

Opening-test lives only for every game change; ordinary lives stay identical. Save version 13: only additive, lazily made private state.

## Findings that shape it (before any change)
- **The S15 smith figure was wrong.** It reported each life's best standing in ANY craft. Measured in smithing, graduate smiths are far below the reported 3.79.
- A young smith owes about 7 gold a season (forge 4, living 3). The order book pays less each season in a row and needs stock money; forging common pieces to sell loses money (sold at 40% of value). Three unpaid seasons strip the forge; rebuilding costs 250. An inexperienced smith therefore loses the forge and has no other way to work.

## Changes
1. **Simulator** (`scripts/career-sim.ts`): profession-specific standing, rank, work, trade income and trade cost; unrelated money apart; same player, race and town for graduate and independent rows; strategies novice / competent / optimized; `plain` (no meta unlocks), `poor` (born destitute); controlled ablations (`cap`, `noupkeep`, `freestock`) labelled as controlled.
2. **Hired bench** (`smith_hire_bench`): in a town with a public forge, a few gold for the season's use at forge level 1. No Unique work, no upgrades, no upkeep.
3. **A shift at a workshop** (`smith_workshop_shift`): once a season, a wage by smithing rank and town, no stock needed, a little practice, the bench free that season. It builds no name: wage work is not work under your own.
4. **Client's own stock:** the two common commissions come with their material. Giving up returns it, or its price is owed.
5. **Commission pay** from parts: hero-supplied material at 1.25 x cost, labour by difficulty, the client's means, standing when agreed, superb bonus. Agreed at acceptance and shown.
6. **Standing thresholds:** unchanged unless the corrected data shows the top standing is easy for graduates.

## Acceptance criteria
1. Reports are per profession, with medians and quartiles for money and shares reaching standing 3 and 4.
2. A never-schooled smith born with nothing can, through visible actions, earn a living and work at smithing without owning a forge, and can get a forge back after losing it.
3. Owning a lit forge stays better: more earned per season, higher work possible.
4. No money loop: wage and bench are once a season; client stock cannot be sold for profit by taking and giving up work.
5. Some independent smiths finish above the median graduate smith in smithing standing and in smithing rank (competent strategy, matched seeds, same town).
6. Ordinary lives, older saves, reload and successors unchanged; tests for each.
