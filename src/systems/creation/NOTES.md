# creation/ — Agent A (§2 character creation, §2.5 beast slots, §4 power-system framework)

Content written: `src/data/creation/*.content.ts`
- `power_systems.content.ts`: magic, martial, style, alchemy, smithing, bond, faith
- `classes.content.ts`: wizard, alchemist, beast_tamer, swordsman, blacksmith
- `family.content.ts`: destitute → noble (social class 0..5)
- `talents.content.ts`: 9 talents, including `beast_star` (+1 beast slot through `slotsMod`) and the locked `dragon_dreamer`
- `flaws.content.ts`: 9 flaws
- `win_paths.content.ts`: every §3 win path

Tests: `npx vitest run src/systems/creation`. There are 24 tests in `content.test.ts`, `system.test.ts` and `creation.test.ts`. `testkit.ts` is a test-only helper.

## 1. Public API

### Effect ops
| op | args | what it does |
|---|---|---|
| `slotsMod` | `{ amount: int }` | Adds to `s.sys.creation.slotMod`, the beast-slot modifier. Use it for the talent, keystone beasts (+1 while bonded, −1 when lost), Beastmasters' Lodge ranks 3 and 5, the Pack Leader feat and artifacts. It can be negative. The schema is strict. |
| `crossTrain` | `{ system: string, amount?: int ≥ 1 }` | Schema request, see §3 below. Raises the cross-training rank cap of a power system for all of its tracks, now and later. For `magic` it also gives +1 school and +1 max tier. Use it for rare events and feats. |

### Beast-slot cap (§2.5)
- Core puts the base (class + race + lineage, capped at 6) in `s.hero.beastSlots`.
- **Effective cap = `modded(s, 'beastSlots', s.hero.beastSlots)`.** It is already clamped to 0..6.
  - The `creation:beastSlots` mod provider adds `slotMod`.
  - It measures every other `beastSlots` modifier (F's keystone provider, item or race mods) and adds exactly the amount that keeps the total within 0..6, the hard cap.
  - The clamp is exact for additive modifiers, so avoid `mul` on this target.
- Exported helper: `beastSlotCap(s)`, the same value rounded. `BEAST_SLOT_HARD_CAP = 6`.
- Cached value for the UI: `s.sys.creation.beastSlotCap`. It refreshes after actions and seasons (hook 510), after every `slotsMod`, and at run start.
- F owns what happens when the cap drops below the party size (beasts flee or must be released).

### Run start (`creation:start`, order 50, before other systems)
- Opens the class's primary track at rank 1. Track keys:
  - `martial` (martial)
  - `alchemy` (alchemy)
  - `smithing` (smithing)
  - `tamer` (bond)
- Single-track secondary systems are opened at rank 1 too. Magic schools (`school:<id>`), styles (`style:<id>`) and faith (`faith:<deity>`) are opened by their owners.
- A track another system already opened keeps its progress.
- Sets the magic cross-training limits, syncs cross-training bonuses, and refreshes the slot cap.

### Post-action hook `creation:sync` and season hook `creation:sync` (order 510)
- Push `crossBonus` into tracks that were opened later. This is idempotent, tracked in `crossApplied`.
- Refresh the cached beast-slot cap.

### Cross-training (§2.2)
- The core `rankCap` formula is unchanged: `class.crossTrainCaps[system] ?? powerSystem.crossTrainCap`, plus `track.capBonus`.
- The content encodes the spec rules:
  - Wizard: martial 3 (Martial Level 3).
  - Swordsman: magic 3 (Adept); style is the Swordsman's `secondary`, so its full cap is Master.
  - Everyone else: alchemy 2 (Journeyman).
- `s.sys.creation.crossLimits.magic = { maxSchools: 1, maxTier: 1 } | null`. It is set for every class whose primary and secondary systems aren't magic. **Magic (B) should read this in `learnSchool`**: a non-magic class can cross-train one Tier 1 school unless `crossTrain` raised the limit.
- Exported helpers:
  - `crossTrainCap(s, system)`
  - `crossTrainView(s)`: for every system, its role (primary, secondary or cross), cap and cap name
  - `roleOf(s, system)`
  - `raiseCrossTrain(s, system, n)`

### Creation helpers (for the UI)
- `creationOptions(part, meta, { mode, race })`
  - `part` is one of class, race, lineage, background, preset, family, talent, flaw.
  - Returns `{id, name, desc, cost, locked, unlock?, random?}`.
  - In custom mode the list starts with `{ id: 'random' }` (export `RANDOM`).
  - Locked entries come from meta `isUnlocked`.
  - Lineage needs `race`; with a random race only Random is offered.
- `resolveRandomParts(opts, meta)` returns `{ opts, rolled }`.
  - It fixes a numeric seed, then replaces every `'random'` part with a seeded pick.
  - It never picks locked content and always stays within budget: fixed parts first, then a random flaw (its refund helps), then background, family and talent among those that still fit.
  - Core is not edited.
- `startRun(opts, meta)` resolves the random parts, calls `newRun`, and records `s.sys.creation.randomParts`.
  - Picking Random for some parts does **not** give the fully random mode's +15% Legacy.

### Other helpers
- `progressView(s)`: one row per track for the Progress screen. Fields: key, system, systemName, role, rank, rankName, xp, need, cap, capName, top, ready.
- `classResource(classId)`: the class's power resource.
- `SYSTEM_TRACK`: map from power system to its track key.
- Pacing (`pace.ts`): `xpBetween`, `seasonsFor`, `focusedPerSeason`, `maxedPerSeason`, `TIER_MULT`, `ONE_TIME_SOURCES`.

### `s.sys.creation` shape
```ts
{ slotMod: number; slotLog: {amount, source, turn}[]; beastSlotCap: number;
  crossBonus: Record<system, number>; crossApplied: Record<trackKey, number>;
  crossLimits: { magic: { maxSchools: number; maxTier: number } | null }; randomParts: string[] }
```

No actions, conditions, check providers, odds revealers or combat providers are registered here.

## 2. Power-system conventions (fixed; other agents rely on them)

| id | resource | ranks (index 0 first) | breakthroughAt | xpBase | track key |
|---|---|---|---|---|---|
| magic | mana | Untrained, Novice, Apprentice, Adept, Expert, Master, Grandmaster, Archmage | 3–7 | 110 | `school:<id>` (× tier mult) |
| martial | vigor | Untrained, Trainee I, Trainee II, Blade I, Blade II, Veteran I, Veteran II, Master I, Master II, Grandmaster, Sword Saint | 3,5,7,9,10 | 250 | `martial` |
| style | vigor (no regen of its own) | Untrained, Novice, Apprentice, Adept, Expert, Master | 5 | 120 | `style:<id>` |
| alchemy | focus | Untrained, Novice, Journeyman, Adept, Expert, Master, Grandmaster, Grand Alchemist | 3,5,7 | 480 | `alchemy` |
| smithing | heat | Untrained, Novice, Journeyman, …, Legend-Smith | 3,5,7 | 440 (slow early curve) | `smithing` |
| bond | bond | Untrained, Herder, Handler, Keeper, Trainer, Beastmaster, Warden, Primordial Warden | 4,7 | 620 | `tamer` |
| faith | devotion | Uninitiated, Acolyte, Devotee, Deacon, Priest, High Priest, Saint, Avatar | 3,5,7 | 500 | `faith:<deity>` |

**Source ids.** Use these as the `source` of XP ops so the season caps apply:
- magic: study, practice, combat, mentor, contract, tome
- martial: drill, spar, combat, arena, master, manual
- style: drill, spar, combat, master, manual
- alchemy: brew, experiment, contract, mentor, discovery, tome
- smithing: forge, repair, commission, mentor, masterpiece, manual
- bond: care, train, tame, battle, evolve, lodge, manual
- faith: prayer, service, pilgrimage, miracle, contract, tome

**Pacing.** This is checked by a test.
- Focused pace means each regular source is used once a season at its nominal `xp`.
- At that pace, reaching the top takes:

| system | seasons |
|---|---|
| martial | about 99 |
| alchemy | about 95 |
| smithing | about 90 |
| bond | about 89 |
| faith | about 101 |
| magic, Archmage of a Tier 4 school via the Adept chain T1→T2→T3 | about 125 |

- If every source hits its cap every season, each still takes 55–75 seasons, and four slots a season can't do that.
- The XP amounts in system actions should be close to each source's `xp`.

## 3. Schema change requests
1. Add to `EffectOps`, under Agent A:
   ```ts
   crossTrain: { system: string; amount?: number };   // raise a system's cross-training cap (rare event / feat)
   ```
   Until then it is declared by declaration merging in `creation/index.ts`.
2. Optional: give `Class` a `mods: z.array(Modifier).default([])` field (and have core `collectMods` read it). Then class passives such as the Alchemist's toxicity tolerance can be modifiers instead of flags. For now the tolerance is the flag `toxicity_tolerance = 30`.

## 4. Content Phase 3 must provide (referenced by class `startEffects` and `titleTrack`)
- Schools: `fire`, `water`, `earth`, `air`. The Wizard gets one, or a pair, at rank 1.
- Recipes: `healing_draught`, `stamina_tonic`, `antidote`, `mana_tonic`.
- Ingredients: `emberroot`, `silverleaf`, `bloodmoss`.
- Beasts: `ash_hound`, `meadow_hawk`, `mossback_boar`. These are common starter beasts; the Tamer gets one at bond 2.
- Styles: `flowing_river`, `iron_mountain`, `gale_step`. The Swordsman gets one.
- Weapons: `iron_sword`, `smith_hammer`.
- Material: `iron`.
- Titles (track = class id):
  - wizard: magus, high_magus, archmagus
  - alchemist: apothecary, master_alchemist, grand_alchemist
  - beast_tamer: handler, beastmaster, primordial_warden
  - swordsman: blade, sword_master, sword_saint
  - blacksmith: journeyman_smith, mastersmith, legend_smith
- Meta unlock `talent_dragon_dreamer` (kind `reroll` or `relic`), for the locked talent.
- Races should set `beastSlots`: Beastfolk 1. Future classes: Ranger `beastSlots: 3` (base 1 + 2), Druid 2.
- Backgrounds and races are not written here. Presets bundle `class`, `race`, `family` and `talent` ids from this folder.

## 5. UI (Phase 5)
- Creation screen.
  - Mode picker: preset, custom or random.
  - In custom mode, one picker per part from `creationOptions`, with Random first, locked entries greyed out with their unlock name, and costs shown as ±points.
  - A budget bar from core `creationCost`.
  - Start with `startRun`.
- Class cards: strengths, weaknesses, the primary power system and its resource colour, the win path name, beast slots.
- Progress screen: `progressView` rows grouped by role, with a rank bar (`xp / need`), the cap name, a "Breakthrough ready" badge, and a lock icon at the cap for cross-trained systems.
- Beasts panel: "Party n / `beastSlotCap`", with a tooltip from `slotLog`.

## 6. Integration
- **Flags written by class kits:** `owns_forge`, `forge_level` = 1 (smithing E), `beast_sense` (beasts F, odds revealer), `toxicity_tolerance` = 30 (alchemy D), `noble_blood` (noble family; standing G and events).
- **Meters written by family statuses and flaws:** `prestige`, `influence`, `infamy`. The family sets `social_class` through core.
- **Ops used from other agents:** learnSchool (B), learnStyle (C), learnRecipe and ingredient (D), weapon and material (E), beast (F). The `beast` op must respect the party cap.
- **Magic (B):** read `s.sys.creation.crossLimits.magic` when a non-magic class learns a school.
- **Beasts (F):** read the cap with `modded(s,'beastSlots',s.hero.beastSlots)`. Either apply `slotsMod` ±1 when a keystone is bonded or lost, or register its own `beastSlots` modifier (both are clamped). The Lodge (I) and the Pack Leader feat (G) use `slotsMod +1`.
- **Check sources:** `alchemy`, `smithing` and `tamer` exist in the schema but nobody is assigned them in README. I did not register them, to avoid overriding D, E or F.
