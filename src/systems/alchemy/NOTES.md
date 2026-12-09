# Alchemy (§7, Agent D): notes

Files: `index.ts` (registration), `state.ts` (sys state, constants), `props.ts` (property math, gathering pool),
`craft.ts` (gather, brew, experiment, mishaps, transmutation, breakthrough), `market.ts` (buy/sell, saturation),
`toxicity.ts` (toxicity, sickness, traits), `apothecary.ts` (shop property), `testkit.ts` + `alchemy.test.ts` (27 tests).

## 1. Public API

### Effect ops (all have zod schemas)
| op | args | behaviour |
|---|---|---|
| `alchemyXp` | `amount, source?` (default `'event'`) | `gainXp('alchemy', amount, source, ctx.scale)`. Opens the track lazily at rank 0 |
| `learnRecipe` | `recipe` | adds to known recipes |
| `ingredient` | `id, qty?` (negative removes; affordable-checked) | `id: '*'` = roll `qty` ingredients from the local gather pool |
| `potion` | `id, qty?` (negative removes; affordable-checked) | potion inventory (separate from `s.inventory`) |

### Conditions
- `alchemyRank: { min? }`: alchemy track rank ≥ min (0 Untrained … 7 Grand Alchemist).
- `recipe: '<id>'`: the recipe is known.

### Actions (all in category `alchemy`)
| id | params | slots | fatigueKey | notes |
|---|---|---|---|---|
| `alchemy_gather` | `{ season?: boolean }` | 1 (4 if season) | `alchemy:gather:<loc>[:season]` | 2–3 finds in the wild, 1–2 in towns (×3 rolls for a season); count × ctx.scale; danger can hurt you; hidden in dungeons |
| `alchemy_buy` | `{ kind: 'ingredient'\|'potion', id, qty? }` | 0 | none | needs `market`; price = value × 1.25 × wealth mult × `price:buy` |
| `alchemy_sell` | same | 1 (a market day) | `alchemy:sell:<id>` | value × 0.6 (potions) / 0.4 (ingredients) × wealth mult × 0.85^saturation × ctx.scale × `price:sell` |
| `alchemy_brew` | `{ recipe, batches?, ingredients? }` | recipe.slots × batches (max 4) | `alchemy:brew:<recipe>` | known recipe, rank ≥ minRank, focus 4/slot |
| `alchemy_experiment` | `{ ingredients: string[] }` (2–4, repeats allowed) | 1 | `alchemy:experiment` | focus 8 |
| `alchemy_drink` | `{ potion }` | 0 | none | applies `potion.effects` + toxicity |
| `alchemy_transmute` | `{ potion? }` (reagent of kind `transmutation`) | 2 | `alchemy:transmute` | rank ≥ 2, 10 gold of base metal, focus 10 |
| `alchemy_breakthrough` | `{ ingredients?, potion? }` | 4 | none | hidden unless the track is `ready`; focus 20 |
| `alchemy_open_shop` | none | 2 | none | rank ≥ 1, town or city with a market, costs 120 × wealth mult |
| `alchemy_stock_shop` | `{ potion, qty? }` | 0 | none | must be at the shop |
| `alchemy_close_shop` | none | 0 | none | returns the stock to you |

Wealth mult = 0.7 + 0.1 × Region.wealth (from 0.8 to 1.2).
Focus is spent only when the hero has a `focus` resource, so non-alchemists pay no focus.

**Brewing.** Each batch consumes its ingredients and rolls d20 + alchemy against `recipe.dc` (label `alchemy`).
- crit: qty + 1
- success: qty
- partial: qty − 1 (at least 1)
- fail: nothing, plus 3 toxicity

Property inputs are met by the `ingredients` param, or greedily from your stock. XP is 8 + 4 × minRank from source `brew`.
Brewing product `philosophers_stone` or `elixir_of_life` applies `{op:'win', path:<product id>}`, and so does discovering it.

**Experimentation.** The chosen ingredients are consumed and their property vectors summed. The candidates are
undiscovered `discoverable` recipes with minRank ≤ rank + 1 whose inputs are all met; the most specific one wins.
- **With a candidate:** roll d20 + max(alchemy, Intellect/2) against dc + 2.
  - Success or crit learns the recipe, makes 1 potion (qty + 1 on a crit), adds XP 20 + 10 × minRank and Prestige +(1 + minRank).
  - Partial is a hint: the recipe id goes into `hints`.
  - Fail is a mishap.
- **Without a candidate:** 50% inert, 50% mishap.
- **Mishap weights:**
  - explosion 1 + 1.5·volatile + 0.5·heat: lose health, and 35%+ chance of injury `alchemy_burns`
  - poison 1 + 1.5·toxic: toxicity 8 + 3·toxic
  - unexpected 1.5 + arcane + 0.5·(spirit + lunar): one random common/uncommon/rare potion
- Fully deterministic on the run RNG.

**Transmutation.**
- Yield: (30 + 15 × rank) × tier multiplier (crit 1.5, success 1, partial 0.4, fail = explosion), × 0.6 per earlier transmutation this season, × ctx.scale.
- **Legal:** the mint takes 25%.
- **Illegal:** where `Region.laws.transmutation === false` (schema request) or flag `alchemy:transmute_banned:<region>` is set.
  - You get the full yield, plus Infamy +2.
  - Chance of being caught: 20%, plus 10% for each earlier transmutation this season.
  - If caught: the yield is lost, you are fined 50 + yield (debt allowed), Infamy +8, Reputation($region) −15.

**Breakthrough** (into rank r, at the power system's `breakthroughAt`). It needs two things:
- ceil(r/2) ingredients of rarity ≥ rare (≥ epic when r ≥ 6).
- A great work: a held potion tagged `great_work` of rarity ≥ uncommon (r ≤ 3), rare (r ≤ 5) or epic, OR the flag `alchemy:great_work` (set by an event or contract, e.g. a plague cure; consumed).

Then roll d20 + max(alchemy, Intellect/2) against 10 + 2r (Phase 4: was 12 + 2r). The materials are consumed either way.
- Success: `breakthrough(true)` and Prestige +5r.
- Fail: `breakthrough(false)` and +10 toxicity.

### Toxicity
- **Gain:** raw ÷ tolerance. Tolerance = `modded('toxicity:tolerance', 1.5 for alchemists, else 1)`, minimum 0.25.
- **Sickness at ≥ 60:** rolled on every gain and in the season hook, with chance (tox − 50)/60.
  - Each bout costs health 5 + (tox − 60)/4 and 10 stamina.
  - It has a 25% chance (35% at ≥ 80) of leaving a permanent trait: good 40% (50% for alchemists), bad otherwise.
- **Traits** are injuries plus flag `alchemy:trait:<id>`:
  - built-ins: `tox_good_iron_gut`, `tox_good_night_sight`, `tox_bad_tremors`, `tox_bad_ashen_skin`, `tox_bad_weak_lungs`
  - any content injury whose id starts with `tox_good_` or `tox_bad_` joins the pool
  - built-ins with no injury content get fallback mods from the mod provider `alchemy:traits`
- **100 = death:** core loss check `poison` (cause `toxicity`). Core lowers toxicity by 10 each season.

### Season hooks
- `alchemy:season` (520): market saturation halves, the transmute counter resets, toxic sickness roll.
- `alchemy:apothecary` (560):
  - **Upkeep:** 10 + 6 × wealth (`pay`, debt allowed).
  - **Walk-in income:** (4 + 4 × rank) × wealth mult, halved if you are outside the shop's region.
  - **Shelf sales:** up to 2 + rank/2 potions from stock at 70% of value, sharing the regional saturation. Illegal potions sell for ×1.6 and add +1 Infamy each.
  - **XP:** 5 from source `apothecary`.
  - **Inspection chance:** 10%, +15% if you hold illegal stock, + Infamy/500.
  - **Inspection with contraband:** it is seized, 80 gold fine, Infamy +6, Reputation −10, and a 30% chance the licence is revoked (the shop is lost).
  - **Clean inspection:** Reputation +2, Prestige +1.

### Providers
- **Check source** `{ alchemy: true }`: rank × 2 (null if the hero has no alchemy track). Alchemy checks use the label `alchemy`, so `check:alchemy` modifiers apply.
- **Capabilities:**
  - `alchemyRank` returns one option (`alchemy:rank`, bonus = rank − required).
  - `potion` takes a potion id, `kind:<kind>` or `tag:<tag>` and returns one option per matching held potion (`potion:<id>`, bonus 2).
    Contracts that consume the potion should apply `{op:'potion', id, qty:-1}`.
- **Combat provider `alchemy`:** every held potion of kind bomb, healing, buff, vigor, stamina, mana, poison, antidote or mutagen becomes an option.
  - **id:** `potion:<id>`.
  - **kind:** attack, heal, buff, debuff or utility.
  - **power:** tag `power:N`, else by rarity (6/10/16/24/34).
  - **element:** from tag `element:<x>`.
  - **cost:** `[{op:'potion', id, qty:-1}]`.
  - **uses:** min(qty, 3).
  - **onUse:** drunk potions (not bombs or poisons) add their toxicity. Potion `effects` are NOT applied in combat; L uses `power`.
- **Run start `alchemy:start` (500):** a class whose primary or secondary system is `alchemy` starts at rank 1 (Novice).
- **Mod provider `alchemy:traits`:** described above. No odds revealer. Odds come from the core `oddsView` on the checks above.
- **Modifier targets read:** `toxicity:tolerance`, `price:buy`, `price:sell`, `alchemy:illegal_risk`, `check:alchemy`, plus the core `xp:alchemy`.

### Meters and progress
- **Meters written** (each only if the meter exists):
  - `infamy`: illegal sales, transmutation, inspections
  - `reputation` (key `$region` or the shop's region): getting caught, inspections
  - `prestige`: discoveries, breakthroughs, clean inspections
- **Meter read:** `infamy` raises the risk of being caught.
- **Progress track:** key `alchemy`, system `alchemy`.
- **XP sources used:** `gather`, `brew`, `experiment`, `transmute`, `apothecary`, `event` (the op default). Phase 3 should give the first five season caps in the powerSystem content.
- **Stats bumped:** `potionsBrewed`, `experiments`, `recipesDiscovered`, `alchemyExplosions`.

### `s.sys.alchemy`
```ts
{ ingredients: Record<id, qty>; potions: Record<id, qty>; recipes: string[]; discovered: string[]; hints: string[];
  saturation: Record<`${region}:${itemId}`, number>; transmuted: number;
  apothecary?: { location; region; openedTurn; stock: Record<potionId, qty>; inspections; last?: { income; upkeep; sold; inspected } };
  sickness: number; traits: string[]; experiments: number; brewed: number;
  last?: { outcome: 'discovered'|'hint'|'explosion'|'poison'|'unexpected'|'inert'; recipe?; product?; ingredients: string[] } }
```

## 2. Content Phase 3 should write
- **powerSystem `alchemy`:**
  - resource `focus`
  - ranks `[Untrained, Novice, Journeyman, Adept, Expert, Master, Grandmaster, Grand Alchemist]`
  - sources `gather`, `brew`, `experiment`, `transmute`, `apothecary`
  - `breakthroughAt`, e.g. `[3, 5, 7]`
  - see `testkit.ts` for a working example
- **Alchemist class:** `powerSystem: 'alchemy'`, a `focus` resource, and startEffects of 4 × `learnRecipe` plus some `ingredient` and gold.
- **winPaths:** `philosophers_stone` and `elixir_of_life`.
- **Potions with the same ids as those win paths**, plus non-discoverable recipes (minRank 7) that produce them from legendary ingredients.
- **Potions:**
  - kinds per schema
  - tags: `beast_feed` and `catalyst` (read by beasts/F), `great_work` (breakthrough masterpieces), `element:<x>` and `power:N` (combat)
  - at least one of kind `transmutation` (the reagent)
  - `illegal: true` for contraband
- **Recipes:** mostly prop-based inputs, so experimentation can find them. Use `discoverable: false` for teach-only recipes.
- **Ingredients:** use `regions` (region or location ids) and `seasons`, or `Region.ingredientPool`.
- **Injuries:** `alchemy_burns`, plus optional `tox_good_*` / `tox_bad_*` traits with mods.
- **Flags for events and contracts:** `alchemy:great_work`, `alchemy:transmute_banned:<region>`.

## 3. Schema change requests
```diff
 // Region.laws
-  laws: z.object({ gambling: ..., necromancy: ..., illegalBeasts: ... }).strict().default({}),
+  laws: z.object({ gambling: ..., necromancy: ..., illegalBeasts: ..., transmutation: z.boolean().default(true),
+                   illegalPotions: z.array(z.string()).default([]) }).strict().default({}),
```
- **Reason:** transmutation legality per region. Meanwhile the flag `alchemy:transmute_banned:<region>` is used, and the code already reads `laws.transmutation`.
- **`illegalPotions`** would allow per-region contraband; today `Potion.illegal` is global.
- **Optional:** `Potion.power?: z.number()` for combat, instead of the `power:N` tag.

## 4. UI (Phase 5)
- **Alchemy screen:**
  - rank name and XP bar, focus, and a toxicity bar (warning at 60, death at 100)
  - ingredient bag (props shown as chips), potion bag (drink / sell / stock), known recipes (brew with a batches stepper; odds via `oddsView(s, alchemyCheck(dc))`), hints
- **Experiment bench:** pick 2–4 ingredients, show the summed vector live, then show the result from `sys.alchemy.last`.
- **Market tab:** `marketStock(s)`, `buyPrice` and `sellPrice` (show the falling price as saturation builds), and a warning on illegal sales.
- **Apothecary panel:** stock, last season's books (`apothecary.last`) and the inspection count.
- **Transmute button:** legal/illegal badge.
- **Breakthrough card:** requirements from `breakthroughNeeds(s)`.
- **Combat:** the potion list (provided).

## 5. Integration
- **beasts (F):** feed or catalyse with `capabilityOptions({potion:'tag:beast_feed'})` / `'tag:catalyst'`, or read `s.sys.alchemy.potions`, and consume with `{op:'potion', id, qty:-1}`.
- **dungeons (J):** use `{op:'ingredient', id:'*'}` or a specific id in loot tables.
- **institutions (I):** contracts can require `{alchemyRank:n}` or `{potion:...}`. A plague-cure contract should set `alchemy:great_work`.
- **combat (L):** consumes the potion options. I do not use an after-hook.
- **standing (G):** uses the meters listed above.
- **creation (A):** the run-start hook only raises the alchemy rank to 1 for alchemists, so it is idempotent with any generic track opening.
