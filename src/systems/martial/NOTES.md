# Martial (Agent C, §6) — NOTES

Files: `index.ts` (install + registrations), `state.ts` (constants, `s.sys.martial`, helpers), `logic.ts` (XP, styles,
level sync, trials), `martial.test.ts` (36 tests).
Imports core modules directly (`../../core/registry`, `../../core/db`, …), **not** the `../../core` barrel: the barrel
re-exports `boot.ts`, whose eager `import.meta.glob` loads every other system's half-built `index.ts` in tests.

## 1. Public API

### Progress tracks
- `martial` (power system `martial`, resource `vigor`): rank index 0..10 = Untrained, Level 1–10; `breakthroughAt [3,5,7,9,10]`.
- `style:<styleId>` (power system `style`): ranks Untrained, Novice, Apprentice, Adept, Expert, Master (index 0..5).
  Learning a style opens it at 1 (Novice). **Style rank is capped by Martial Level**: `styleCap(L) = min(5, 1 + ceil(L/2))`.
  So Novice at L0, Apprentice at L1–2, Adept at L3–4, Expert at L5–6, Master at L7+. The cap is written to `track.maxRank`.
- XP source ids (Agent A's power-system content should declare them with season caps):
  `drill, spar, combat, arena, master, manual, meditate, training, event, technique`. If a source is missing from the
  content, a fallback cap applies (`FALLBACK_CAPS` in state.ts: drill 25, spar 45, combat/arena 90, master 70, meditate 10,
  training 70, event 60, technique 20). `manual` is uncapped but one-time per manual item.

### Effect ops
| op | args | notes |
|---|---|---|
| `martialXp` | `{amount, source?}` (default source `event`) | × ctx.scale; opens the track if needed |
| `learnStyle` | `{style}` | refused (note in ctx) if `honorMin` > Honor or `martial_dishonored` flag set |
| `styleXp` | `{style, amount, source?}` | `style:'*'` = best style. Dishonorable styles ×1.3; honorMin styles ×0.5 while Honor < honorMin |
| `martialBreakthrough` *(new, declaration-merged)* | `{result:'crit'|'success'|'partial'|'fail', kind?:'duel'|'dungeon'|'vision'}` | applies a trial result from an event; no-op unless a breakthrough awaits |
| `martialMend` *(new)* | `{crippling?, vigor?}` | heals crippling and/or Vigor sickness |

### Conditions
`martialLevel {min,max}` · `style {id, rank?}` (`id:'*'` = any style; rank defaults to 1) ·
new: `technique: '<id>'` · `techniqueTag: '<tag>'` (out-of-combat utility, e.g. `outrun`, `hold_gate`, `intimidate`) ·
`martialTrialReady: true|false`.

### Check providers
- `{martial:true}` → `round(level × 1.2)` (−2 if crippled); null if the hero has no martial track.
- `{style:'<id>'|'*'}` → style rank × 2; null if the style isn't known.

### Capability providers
- `{martialLevel:n}` → option `martial`, bonus = level − n.
- `{style, rank}` → every learned style at ≥ rank (`style:'*'` any), option ids `style:<id>`.
- `{weaponType, martialLevel?}` → every learned style using that weapon (and level ≥ martialLevel if given).
- `{techniqueTag}` → known techniques with that utility tag (option ids `tech:<id>`). Not in the schema union yet (see §3).

### Combat provider `martial`
- stats: hp 4L, atk 2L + best style rank (+rank again for aggression/power), def L (+rank for defense/counter),
  spd L/2 (+rank for speed); ×0.8 if crippled.
- options: each known technique the hero has the Vigor for. id `tech:<id>`, power = `power × (1 + 0.15 × ranks above the
  technique's rank) × (1 + 0.05 L)`, cost `[{res vigor −v}]` plus `{meter honor −5}` if dishonorable. Kind mapped from
  the technique kind; a `utility` technique tagged `outrun` becomes `flee`. Tags: `martial`, `style:<id>`, weapon, focus,
  `dishonorable`, utility tag.
- onUse: style XP (`technique` source); dishonorable technique → `markDishonor` (sets `s.flags.martial_dishonored`).
- after: martial XP win 30 / loss 12 / fled 5 (source `combat`, or `arena` with 35 for a win when `context==='arena'`),
  plus style XP for the styles used (or the best style).

### Modifier provider `martial`
- Per Martial Level: `res:health:max +3`, `res:stamina:max +3`, `res:vigor:max +4`, **`lifespan:bonus` +1 (years)**.
- Vigor sickness: `res:vigor:max −5×target` until it expires.
- Crippled (fallback, only if no `crippled` injury content exists): `attr:agility −2`, `attr:might −1` per severity.
- **`weapon:affinity +1`** for martial characters (see §5).

### Actions (category `martial`)
| id | params | slots | fatigueKey | summary |
|---|---|---|---|---|
| `martial_drill` | `{style?}` | 1 | `martial:drill` | −8 stamina; 15 martial XP + 10 style XP (source `drill`) |
| `martial_spar` | `{npc?, style?}` | 1 | `martial:spar` | −12 stamina; partner must be here and Friend+ (`relTier` if registered, else rel ≥ 20). Without an npc: needs location service `training_hall` or flag `martial_hall_access`. XP 20 + 4×(partner skill − level, 0..5); 15% chance of −4 health; rel +1 |
| `martial_master` | `{npc, style?}` | 2 | `martial:master` | fee 25+10L gold, rel −2. Master must be here, `skills.martial` > your level, Acquaintance+. A master with `honor ≥ 30` needs Honor ≥ min(60, npcHonor−20) and refuses dishonored heroes. 50 martial XP; teaches a style in `skills["style:<id>"]` to a Confidant (rel ≥ 61 fallback), else style XP if the master's rank is higher |
| `martial_season` | `{style?}` | 4 | `martial:season` | start of season only; 10 gold + 20 stamina; 60 martial XP (`training`) + 40 style XP + 1 focus |
| `martial_meditate` | – | 1 | `martial:meditate` | Level ≥ 1. +30% Vigor, +2 focus (max 4), 6 XP (`meditate`) |
| `martial_trial` | `{kind:'duel'|'dungeon'|'vision'}` | 1/2/1 | `martial:trial` | hidden unless a breakthrough awaits. One per season. Costs: duel 10×target gold, dungeon 2×target health (needs ≥ 50% health), vision target sanity |
| `martial_manual` | `{item}` | 1 | `martial:manual:<item>` | items tagged `martial_manual`, once each: 40 XP; tags `style:<id>` teach the style (Honor rules apply) or give 40 style XP |
| `martial_saint` | – | 1 | – | Level 10 + a style at Master → `{op:'win', path:'sword_saint'}` |

**Trials.** DC = 12 + 2×target + (duel 0, dungeon −1, vision +1) + 3 if crippled. Bonus = martial bonus + best style rank +
attr/4 (might, agility, willpower) + focus. Odds are words unless an odds revealer returns `exact` for a check labeled
`martial_trial` (`trialOdds(s, kind)` gives the view). Results:
- success/crit: next level; `stats.depth_legacy += 2×target`; Fame +2×target (+target on crit); duel: Honor +3; Vigor refilled.
- partial: progress setback (core: back to 60% of the step), Vigor halved.
- fail: setback, injury `trial_wound` if that content exists (else −4×target health), Vigor sickness for 1+ceil(target/3)
  seasons; at target ≥ 7 a crippling chance of 0.1×(target−5) (injury `crippled` if it exists, plus `sys.crippled`).

**Sword Saint** is never automatic: reaching Level 10 only logs that the road is open and adds deck key `martial_saint`.
The win comes from the `martial_saint` action, or from an event choice with `cond {martialLevel:{min:10}}` applying
`{op:'win', path:'sword_saint'}`. Title is "Weapon Saint" when the best style's weapon is not sword/greatsword.

### Season hook / run start / post-action
- `martial:start` (runStart 500): classes whose powerSystem or secondary is `martial` start at Level 1 with full health,
  stamina and Vigor.
- `martial:sync` (post-action): picks up level changes made by anyone (heals +3/+3/+4 per level gained, Vigor pool for
  cross-trainers (base 10), style caps, `martial_affinity` flag, realm logs).
- `martial:season` (order 520): focus −1, Vigor sickness expiry, clamp Vigor to max.

### Deck keys (deck provider)
`martial` (Level ≥ 1), `martial_trial` (breakthrough awaits), `martial_saint` (Level 10).

### `s.sys.martial`
```ts
{ styles: string[]; manuals: string[]; dishonorUses: number; focus: number; seenLevel: number; lastTrial?: number;
  trials: { attempts; passed; failed }; vigorSick?: { until: number; amount: number }; crippled: number }
```
Flags written: `martial_dishonored` (sticky; Phase 3 atonement content may `unflag` it), `martial_affinity`.
Flags read: `martial_hall_access`.

Exported helpers (for UI/sim): `level, realmName, bestStyle, styleRank, knownTechniques, techniqueTags, techniquePower,
trialOdds, trialTarget, TRIALS, styleCap, ms, markDishonor, techniqueCost`.

## 2. Content Phase 3 should write
- `powerSystem` `martial` and `style` (Agent A), with the source ids above. Martial classes: `powerSystem:'martial'`,
  `secondary:['style']` (else style tracks hit the cross-train cap). Start styles via class `startEffects: [{op:'learnStyle'}]`.
- `martialStyle` × 8 (Flowing River, Iron Mountain `honorMin`, Gale Step, Red Ember, Moonless Edge `dishonorable`, …) and
  `technique`s (3 per style rank). Give out-of-combat `utility.tag`s: `outrun`, `hold_gate`, `intimidate`, `climb`, `disarm`, ….
  Red Ember-style Health costs: put them in event choice costs (techniques only carry a Vigor cost).
- `injury` `trial_wound` (temporary, curable) and `crippled` (permanent, with mods like agility −2). If `crippled` exists
  its mods replace the fallback mods.
- `winPath` `sword_saint`.
- Items `kind:'manual'` with tags `martial_manual` and `style:<id>`.
- NPC masters: `skills: { martial: 6, 'style:flowing_river': 5 }`, `honor` ≥ 30 for honorable masters.
- Events in decks `martial`, `martial_trial` (duel a master / solo floor / vision, using check
  `{using:[{martial:true},{style:'*'}]}` and outcomes `martialBreakthrough`), `martial_saint`. Choices with
  `show:{techniqueTag:'outrun'}` + cost `{res vigor −X}` for technique utility (add `{meter honor −5}` for dishonorable use).
- Locations with service `training_hall`.

## 3. Schema / core change requests
1. **Lifespan (core aging):** `builtins.ts` `core:aging` should use
   `const life = (find('race', s.hero.race)?.lifespan ?? 80) + modded(s, 'lifespan:bonus', 0);` (modded with base 0).
   Martial provides `lifespan:bonus` (+1 year per level); others (elixirs, Undead) can use it too.
2. Capability union: add `z.object({ techniqueTag: z.string() }).strict()` (provider already registered).
3. Declare in `schemas.ts` (currently declaration-merged from `martial/index.ts`):
   `EffectOps.martialBreakthrough: { result: 'crit'|'success'|'partial'|'fail'; kind?: 'duel'|'dungeon'|'vision' }`,
   `EffectOps.martialMend: { crippling?: boolean; vigor?: boolean }`,
   `CondLeaves.technique: string; techniqueTag: string; martialTrialReady: boolean`.
4. Optional: `MartialStyle.honorMin` is enough; consider `Technique.cost?: Effects` for Health-costing styles (Red Ember).
5. Core rounding: `gainXp` caps before `Math.round`, so a cap can be exceeded by 1 XP. Harmless.

## 4. UI (Phase 5)
- Martial panel: Martial Level + realm name, XP bar (`track.xp / xpToNext`), "Breakthrough awaits" badge, Vigor bar
  (show reduced max during Vigor sickness, with seasons left), focus pips (0–4), crippled marker, dishonored marker
  (with "honorable masters refuse you"), affinity badge.
- Styles list: name, weapon, focus, rank name, cap from level, honorMin/dishonorable badges; techniques per rank with
  Vigor cost, power, utility tag, locked/unlocked.
- Action buttons: drill, spar (pick a Friend here), train with master (fee shown), season of training, meditate,
  trial (three choices with cost text `trialCostText` and odds words), study manual, "Walk the Saint's Road".

## 5. Integration
- **Honor** meter: read for gates; written by duel trials (+3) and dishonorable technique costs (−5).
- **Fame** meter: breakthroughs. `stats.depth_legacy` for Legacy.
- **Relationships (H)**: `relTier` used when registered (Friend for sparring, Acquaintance for masters, Confidant to be
  taught a style); fallbacks rel ≥ 20 / 6 / 61. Master training costs −2 relationship.
- **Weapon affinity (E):** apply weapon abilities fully when `s.flags.martial_affinity` is set (equivalently
  `modded(s,'weapon:affinity',0) >= 1`); otherwise apply a reduced version unless the weapon is `magical`. Martial
  characters = class power system/secondary includes `martial`, or Martial Level ≥ 5.
- **Combat (L):** pays option costs, calls `onUse` and `after`; `context:'arena'` routes XP to the `arena` source.
- **Arena (K) / dungeons (J) / contracts (I):** use `martialXp` with sources `arena` / `combat`; requirements via the
  capabilities above. Guild halls can set `martial_hall_access`.
- **Creation (A):** owns the power-system content; I open the `martial` track (rank 1) for martial classes at run start
  (idempotent with `openTrack`).
