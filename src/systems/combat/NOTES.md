# Combat (Agent L, §3)

Files: `balance.ts` (all tuning knobs), `engine.ts` (pure seeded auto-battle), `resolve.ts` (stats, options, plans,
resolution, aftermath, injuries, assassination), `index.ts` (`install()`), `combat.test.ts` (23 tests).
Content: `src/data/combat/injuries.content.ts` (16 injuries).

## 1. Public API

### Effect op
`{ op: 'combat', enemy, context?, onWin?, onLose?, deadly? }` (strict zod schema).
- Builds the hero's stats, gathers provider options and allies, uses the stored plan if it matches (same enemy,
  same context, same season), otherwise an auto plan, and then resolves the fight on the run RNG.
- **Win**: provider `after` hooks run, then `loot` with `Enemy.loot` (if the `loot` op is registered), then Fame
  `5 + 2×level` for `named` enemies (via `meter`), then `onWin`.
- **Lose**: `onLose` runs.
  - If `deadly` and you were knocked out, you die: `endRun(loss, 'death')`, unless `s.flags.death_ward` is set.
    A ward is consumed (true, or a number counted down), leaves you at 1 health and very likely injured.
  - Otherwise you are left at least 10% health, with an injury roll (45%, or 70% if knocked out).
- **Fled**: neither `onWin` nor `onLose` runs.
- A win that leaves you under 20% health has a 10% injury roll.
- **Always**:
  - Damage persists to `res.health`; a provider/`combat:hp` "ward" absorbs first.
  - Stamina drains by 1 per round (at most 12).
  - Evil enemies drain 3 Sanity.
  - Options tagged `dark` add 2 Corruption, or 4 against an evil enemy.
- Flags set: `s.flags['combat:last'] = 'won'|'lost'|'fled'` and `s.flags['combat:last_enemy']`. Content can branch
  on them in later effects of the same outcome, e.g. `if { flagIs: { id:'combat:last', value:'fled' } }`.
- Stats: `fights`, `combat_wins`, `kills`, `named_kills`, `combat_losses`, `combat_flees`, `deadly_fights`,
  `injuries_treated` (and core `injuries`).

### Functions (exported from `index.ts`, for UI and tests only. Systems must not import them)
- `prepareCombat(s, enemyId, context?, deadly?) → CombatView`. It is pure: it uses a forked RNG and never advances
  `s.rng`. The view holds:
  - the enemy, with tier, element, weak/resist and stats
  - your stats, your combat level and tier, and your injuries
  - `options` (each with `eff` = power after injury mods, `available`, `why`)
  - `allies`, `maxPicks`, `autoPlan`
  - `estimate` (`{pWin, band, exact, text}`): words unless an odds revealer returns `'exact'` for the check
    `{label:'combat'}`
- `estimate(s, enemyId, chosen, context?, deadly?, autoFlee?)`: recompute the estimate as the player toggles picks.
- `setPlan(s, enemyId, chosen, {context?, autoFlee?, deadly?}) → {ok, why?}` and `clearPlan(s)`.
  - `maxPicks`: 2, plus 1 per 3 ranks of the best progress track, at most 4. Modifier `combat:picks` adds to it.
  - A plan is used once, and only in the same season.
- `heroStats`, `heroLevel`, `tierOf`, `gatherOptions`, `gatherAllies`, `autoPlan`, `rollInjury`, `canTreat`,
  `treatInjury`, `parseCure`, `assassinationEffect(enemy, {onWin?, onLose?})`, `assassinate(s, enemy)`,
  `presentSwornAllies`, `COMBAT_BALANCE`, `simulate`.

### Action
`treat_injury` `{ injury }`.
- Takes 2 slots; fatigue key `treat_injury`.
- Hidden unless you have a curable injury.
- Pays the costs in `Injury.cure` and cures the injury.

### Season hooks
- `combat:injury_mend` (600): each `permanent:false` injury heals with a 25% chance per season.
- `combat:assassins` (650): if `s.flags.assassin_contract` is set, assassins strike with a 35% chance per season.
  - The flag is an enemy id, or `true` for enemy `assassin`. Nothing happens if that enemy is not in content.
  - The strike is a deadly `combat` with context `assassination`. The flag is cleared after it.

### Combat targets (modifiers, read via `mods.ts`)
- `combat:atk|def|spd`: standard, including the `combat:*` wildcard.
- `combat:hp`: ward hit points.
- Exact-only targets:
  - `combat:tag:<tag>`, `combat:kind:<kind>`, `combat:system:<system>`: multiply option power; a multiplier of 0
    blocks the option.
  - `combat:taken:<element>`: incoming damage multiplier.
  - `combat:picks`.

### Private state: `s.sys.combat`
`{ plan?: {enemy, context?, chosen[], autoFlee, turn}, last?: LastFight, history: {turn, enemy, outcome, context?}[≤20] }`.
`LastFight` = CombatResult plus `enemyName, turn, log: string[], healthBefore, healthAfter, injury?, died?, swornAlly?, outcome`.
The UI replays `log`.

### Resolution model (engine.ts)
- Rounds, at most 20. Initiative = spd + d3 each round.
- Damage = atk²/(atk+def) ±15%. Hero crit chance is 5% + 0.5% per Luck point, for ×1.5.
- Element/tag in enemy `weak` ×1.5, in `resist` ×0.6.
- Hero tactics, in priority order:
  1. Heal under 45% health.
  2. Under 25% health: use a flee option, or auto-flee (not in deadly fights; a plan can turn auto-flee off).
     Deadly fights halve the flee chance.
  3. Defend (shield) under 35% health.
  4. Buff, summon and utility first.
  5. Control while the enemy is free (success chance depends on power vs enemy level), then debuff.
  6. The best attack, counting weaknesses. Otherwise a basic attack.
- Allies:
  - They attack each turn and use these abilities: `guard` intercepts hits, `heal` heals the hero (cooldown),
    `stun`.
  - The enemy targets an ally 40% of the time. Downed allies appear in `alliesDown`; summons are excluded from it.
- Running out of rounds: whoever has the higher hp% wins.

## 2. Content expected from Phase 3
- **Enemy**: keep stats within ±25% of `enemyStatsForLevel(level)` (balance.ts):
  hp 14+12L, atk 5+3L, def 3+1.5L, spd 6+L.
  - Tier = ceil(level/2).
  - Use `named` for bosses and rivals (Fame), `evil` for undead and demons (Sanity drain, cursed injuries).
  - `weak`/`resist` take elements or option tags.
  - `loot` = a lootTable id.
  - Provide an enemy `assassin` for assassin contracts.
- **Injury**: `cure` syntax is `;`-separated requirements: `service:<id>`, `gold:<n>`, `item:<id>`, `itemTag:<tag>`,
  `flag:<id>`. Item tags used here: `regrowth`, `panacea`, `antidote`.
  - `rollInjury` picks by enemy element through `INJURY_WEIGHTS` (resolve.ts). If none of those ids exist,
    it uses any injury content.
- **Provider option tags with meaning**:
  - `dark`: adds Corruption.
  - `ranged`, `precision`, `melee`, `heavy`, `breath`, `sound`: injuries penalize these.
  - A `system` value of `magic` is hit by Spirit Scar. Providers should use system ids
    `magic|martial|alchemy|smithing|beasts|social`.
- **Assassination**: content uses `{op:'combat', enemy, context:'assassination', deadly:true}`, or sets the flag
  `assassin_contract`.

## 3. Schema change requests
- (Optional) `combat` effect: add `onFlee?: Effect[]`. Workaround: the flag `combat:last`.
  Zod: `onFlee: z.array(EffectZ).optional()`; EffectOps `combat: {…; onFlee?: Effect[] }`.
- (Optional) `Injury`: add `tags: z.array(z.string()).default([])` and `weight` so content can set the injury pool
  instead of `INJURY_WEIGHTS`.
- (Optional) `Enemy`: add `tags: z.array(z.string()).default([])` (e.g. `fumes`, `beast`, `undead`) for injury
  theming and option matching.

## 4. UI needs (Phase 5)
- **Pre-fight screen** (from `prepareCombat`):
  - Enemy card: name, level/tier, element, weak/resist, named/evil badges.
  - Your stats and level; a "deadly" warning.
  - Option list with cost, effective power and disabled reason. Pick up to `maxPicks`, with Auto as the default.
  - An auto-flee toggle.
  - The win estimate in words or %, updated through `estimate()` as picks change.
  - A Confirm button that calls `setPlan`, then resolves the event choice.
- **Result screen**: replay `s.sys.combat.last.log` line by line. Then show the outcome, health before → after,
  allies downed, a new injury, and whether a sworn ally intervened.
- **Character screen**: injuries with descriptions, cure requirements and a "Treat" button (`treat_injury`).

## 5. Integration
- Reads:
  - `COMBAT` providers (stats/options/allies/onUse/after)
  - core resources `health`, `stamina`, `sanity`, `corruption`
  - progress tracks (for maxPicks)
  - core relations and `s.npcs` (Sworn Allies: value ≥ 80, and relation tag `present` or the NPC at your location)
  - `s.flags.death_ward`, `s.flags.assassin_contract`
  - odds revealers (label `combat`)
- Writes:
  - `res.health/stamina/sanity/corruption`
  - the `injury`/`cure` ops
  - meter `fame` (named kills)
  - the `loot` op (J)
  - flags `combat:last`, `combat:last_enemy`
  - `s.stats` (listed above)
- Arena (K) and dungeons (J): call `combat` with their `context` (e.g. `arena:death`, `dungeon:boss`) and
  `deadly`. Read the result in a provider `after` hook (`r.context`) or through `combat:last`.
- G and H: set `assassin_contract` for nemeses and noble intrigue. D: apply `ruined_lungs` on fume accidents.
- Balance at base stats with no providers:
  - A fresh Swordsman is combat level 2. He wins about 100% at L2 and about 4% at L3; damage taken is roughly
    a quarter to half his health.
  - A bare Wizard is level 1 and relies on spell options.
  - Phase 4 should retune `balance.ts` once providers exist.
