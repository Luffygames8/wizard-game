# Phase 2 progress report: birth and childhood

## Done
- **Every life starts at birth** (`NewRunOpts.startAge`, default 0). A newborn has no profession. The old classes are professions chosen at coming of age (16) with the `come_of_age` action, through `applyProfession`. Childhood gains (attributes, level, talent, friends, mentor, education) are kept, and the family purse set aside at birth is handed over then. `startAge: 16` with a `class` still creates an adult directly; tests and tools use it, and old saves are adults already.
- **Childhood mode** (`src/systems/childhood`, pace 0.25): only childhood actions, `end_season`, `use_item` and `allocate_stat` are allowed. Everything else is refused in core with "Children cannot do that yet." An exceptional event can lift that for one action with the flag `child_exception:<action>`.
- **Time per step**: a year at ages 0–3, half a year at 4–6, a season from 7. A life reaches 10 in 26 steps with 2–4 choices a year.
- **Actions**:
  - Grow up at home (0–3, shaped by family)
  - Play (friends and a rival, as real NPCs)
  - Lessons (basic education from 4)
  - Help the household (6+, field, shop or court by birth)
  - Wander (7+)
  - Practise a discipline (7+, reveals talent)
  - Seek a mentor (10+, a real NPC chosen from your strongest practice)
  - Come of age (16)
- **Basic education by family and realm**: a private tutor (gentry and nobles), the village school (commoners and burghers), a temple charity school or home teaching (the poor), and a crypt-school in the Underworld. Each is recorded in `char.education`.
- **Birth**:
  - hidden seven-level talent in 8 disciplines (weighted: Ordinary 40% … Once in an Age 0.5%)
  - affinities from the race's affinities plus one rolled school
  - innate traits (eyes 25%, birthmarks 20%) with tiers; they awaken at ages 10–13
  - a parent NPC
- **10 childhood events**, by family class (noble feast, harvest festival, hungry winter, shop ledger), region (Ironpeaks forge), realm (Underworld ossuary) and for everyone. They reveal talent, build attributes and give character XP. New conditions: `family`, `familyClass`, `ageStage`, `charLevel`.
- **Per-race creation budgets** (`raceBudget`) with a shown rationale. Points are lost for innate attributes, strong affinities, very long lives and a natural beast bond, and gained for short lives. Budgets range from 7 (fae-touched) to 11 (goblin), and the creation screen shows them.
- **Calamity**: omens at ages 7 and 12 in childhood, a foreshadowing log a year before the trigger, and the trigger window of 15–22 (from Phase 1).
- **Achievements**: every feat is also recorded as an achievement with character XP. Great and legendary feats permanently add +1 to your strongest attribute.
- **Simulator**: bots now play whole lives from birth with a childhood policy that leans towards their intended profession. A bot whose race budget is smaller drops its gift, then its family.
- **Tests**: 6 Phase 2 tests in `systems/childhood/childhood.test.ts`. 445/445 pass; typecheck and build pass.

## Simulator check (sensible_wizard, 12 runs, same seeds)
| start | win | mean age at end | deaths |
|---|---|---|---|
| adult at 16 | 25% | 54.3 | 5 |
| from birth | 25% | 41.7 | 8 |

No crashes. The extra deaths are adults dying in dungeons, not children; the sample is too small to tell whether childhood causes them. Left for the balance phase.

Three problems the simulator found were fixed before this check:
- Childhood attribute gains are capped at +3 per attribute from activities.
- Stagnation resets at coming of age.
- The family's social class no longer decays during childhood.

## Not done yet
- Choosing affinities at creation; at the moment they are generated only.
- Culture as its own creation choice.
- NPC ages: family members and classmates have no age field yet, so they do not age with the world.
- Academy entry at 10–16 (Phase 4), and a child's real age stages with different screens and themes.
- Childhood events are 10 to start with; the spec wants many more by race, family, region and upbringing.
- A full simulator pass across all bots, and recording trigger ages in simulation records.
