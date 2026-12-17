# Phase 10 report: paths, traits and hybrid classes

## Done
- **Innate traits** (new content type `innateTrait`): 18 traits across all six tiers.
  - The six hard-coded Phase 2 traits are kept under the same ids.
  - Kinds: eyes, birthmarks, blood and voice.
  - Natures: cosmetic, weak, dormant, misunderstood, harmful and potent.
  - Each has effects once awakened. Harmful traits carry their cost.
  - Birth rolls up to two traits by weight. Divine and profane traits weigh 0.12 against 30 for an ordinary one.
- **Awakening** now runs at every age, not just 10 to 13, from the new `paths` system.
  - Each trait has an age window and triggers: training (a level gained), stress (low health or sanity), a mentor, a life event (`flag: mark_event`), or age alone.
  - It is rolled at most once a year per trait, from a stream keyed to the trait and the year. Repeating actions or burning rolls can't farm it.
- **Divine and profane** are labels, not morals, and can be wrong. Each trait has a truth and an apparent class, and the character holds a `believed` class.
  - Twilight Mark: believed profane, really divine.
  - Void Eye: believed divine, really profane.
  - A temple reading (`seek_truth_of_mark`) or the Twilight Witness path reveals the truth.
- **Paths** (new content type `path`): Dawnsworn (divine), Ashen Rite (profane) and Twilight Witness (neither).
  - Each has a mentor in a named city, an order, 2 or 3 trials and a transformation with lasting effects.
  - Dawnsworn and Ashen Rite also grant a relic, if it is still unclaimed.
  - New actions: `path_seek_mentor` and `path_trial`.
- **Advanced classes** (new content type `advancedClass`): 9 classes.
  - Hybrids: Spellblade, Rune Knight, Battle Alchemist, Arcane Archer and Spirit Monk.
  - Specialised: War Mage and Beast Warden.
  - Hidden: Starborn Seer and Ashen Pilgrim.
  - Each has in-life requirements and its own combat technique, with a mechanic no ordinary option has (pierce, ward, bind, echo, surge, drain).
  - The hidden ones also need a past-life meta unlock (2 new `metaUnlock` entries). The unlock makes them possible but grants nothing by itself.
  - New action: `take_advanced_class`.
- **Fix**: meta unlocks now reach the run as `unlock:<id>` flags. The `unlocked` condition was reading flags that nothing set.
- **Heredity**: an apprentice may carry each of their mentor's traits, at that trait's heredity chance. This is rolled once per apprentice from a keyed stream, and is never required for Legacy.
- **UI**: a new Marks tab shows known traits (awake or asleep, and what they are believed to be), paths and advanced classes.
- **Save version 10**: the v9→v10 migration gives each trait its believed class and its content tier.
- **Bots**: score taking advanced classes, seeking path mentors, trials and temple readings. The simulator records trait tiers, awakenings, advanced classes and completed paths.

## Tests
- New `src/systems/paths/paths.test.ts` (8 tests):
  - a meta-unlocked hidden class grants nothing (no technique, no modifiers, can't be taken) until its in-life requirement is met
  - without the unlock it stays closed even when qualified
  - a hybrid's mechanic is absent from all ordinary options
  - a character believed profane is shown to be divine
  - completing a path transforms the character
  - rare traits are rare at birth (3,000 births: tier 5 or higher < 2%, divine or profane < 1%)
  - awakening can't be farmed
  - apprentices sometimes inherit traits
- Version assertions were updated from 9 to 10. No behaviour tests were removed. The childhood awakening loop moved into `systems/paths`; no test asserted it.
- Result: 512 tests pass; typecheck and build are clean; content validates with 0 issues.

## Simulator (16 runs per class, all meta, two seed sets)
- **Crashes**: none.
- **Traits**: across 16 lives per class, 12 traits were rolled and 1 was tier 4 or higher.
- **Advanced classes**: wizards became War Mages in 11 of 16 lives, and tamers became Beast Wardens in 12. No other class reached one.
- **Paths**: none completed. They need an awakened trait of tier 3 or higher, which is rare by design.
- **Wins**: Wizard 3/16 and 10/16 on the two seed sets, so wide seed variance. The other classes: 11–14 of 16.
