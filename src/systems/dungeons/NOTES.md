# Dungeons (Agent J, §18)

Files: `index.ts` (install + public exports), `state.ts` (sys shape, constants), `gen.ts` (floor generation),
`loot.ts` (loot tables, carried loot, banking), `delve.ts` (delve flow, rooms, party), `dungeons.test.ts` (26 tests).

## 1. Public API

### Effect ops
| op | args | behavior |
|---|---|---|
| `loot` | `{ table, rolls? }` | Rolls a LootTable `rolls` times (weighted entries). **Outside a delve**: effects applied at once. **Inside**: CARRIED. Positive `gold` is pooled ×depth (1 + 0.25/floor below the first) ×anti-grind; other effect bundles are stored whole and applied on extraction. On repeat clears each non-gold bundle survives only with chance = anti-grind multiplier. Deeper floors: chance of one extra roll (8% per floor, max 60%). `table: "$dungeon"` = the current dungeon's `loot` table. |
| `enterDungeon` | `{ dungeon }` | Drops the hero into a dungeon (moves `s.location` to it, no supplies, no party, no time cost). No-op if already delving or collapsed. Marks it discovered (`dungeon:<id>` flag). |

Anti-grind multiplier = `[1, 0.6, 0.4, 0.25, 0.15][clears]` × the enter action's `ctx.scale` (fatigue key `delve:<id>`).

### Condition
- `inDungeon: boolean` — true while a delve is active.

### Actions
| id | params | slots | notes |
|---|---|---|---|
| `dungeon_enter` | `{ dungeon, supplies?: {torches,food,potions}, companions?: npcId[], beasts?: string[] }` | 1 | Must be at `Dungeon.location`; dungeon must be available. Buys supplies (torch 2g, ration 3g, potion 12g; default = `suggestedSupplies`). Max 3 companions, each alive and Close Friend+ or your apprentice (`NpcRuntime.mentor === 'hero'`). fatigueKey `delve:<id>`. |
| `dungeon_advance` | – | 0 inside a floor, 1 when descending to the next floor | Reveals the next room: consumes supplies, applies modifier drains, sets the pending room (or starts a core event for `event` rooms). |
| `dungeon_extract` | – | 1 | Only at the entrance or between floors (floor end). Banks all carried loot. |
| `dungeon_retreat` | – | 1 | Mid-floor flight: loses 20–40% of carried loot, −5 sanity. |
| `dungeon_use` | `{ supply: 'potions' \| 'food' }` | 0 | Potion: +35% max health. Ration: +30% max stamina, +4 sanity. |

All dungeon actions report `'hidden'` outside a delve, and are blocked while a room is unresolved/unclosed.

### Room flow (own pending-room mechanism)
DungeonRoom choices have the same shape as event Choices and are resolved exactly like the core engine does
(show/enable/cost/check/tiered outcomes/fatigue), but the pending room lives in `s.sys.dungeons.delve.pending`,
not `s.pending`. Exposed functions (exported from `index.ts`):
- `roomView(s): RoomView | undefined` — title/text/kind, floor, enemy `{id,name,level}`, `requirement {label, options: CapabilityOption[]}`, `upkeep` notes (supply/modifier drains on entry), `choices: RoomChoiceView[]`, `result`.
- `chooseRoom(s, key)` — `key` is a content choice index (number) or a system choice id:
  - `fight` / `flee` (combat, elite, boss rooms)
  - `assign:<capabilityOptionId>` (puzzle rooms; one per option that meets `Room.requirement`). Applies the room's choice with `id: "solve"` (hidden from the normal list) or, if none, 1 roll of `$dungeon` loot. An option id `potion:<id>` consumes one potion via the `potion` op.
  - `buy:torches|food|potions` (merchant rooms, ×1.5 price; does NOT close the room)
  - `camp` (rest rooms: −1 ration, +25% health & stamina, +8 sanity)
  - `leave` (puzzle, treasure, shrine, secret, merchant, rest rooms, or any room with no other choice)
- `closeRoom(s)` — dismiss the result; clearing the last room of the last floor completes the dungeon.
- `delveView(s)` — dungeon, floor x/y, room index, map of revealed kinds (`'?'` for unknown), carried `{gold, items[]}`, supplies, light, party, flags `canExtract / atFloorEnd / lastFloor / roomPending`, clears.
- `s.sys.dungeons.report` (after any delve ends) + `dismissReport(s)`.
- Helpers: `dungeonsAt(s, loc?)`, `dungeonAvailable(s, d)`, `eligibleCompanions(s)`, `suggestedSupplies(d)`, `supplyCost(sup)`, `generateFloors(s, d, visit)`, `roomPool(d)`.

Fights: `fight` applies `{ op:'combat', enemy, context:'dungeon:<id>:<kind>', deadly: kind !== 'combat', onWin:[flag _dg_fight=win], onLose:[flag _dg_fight=lose] }`.
Neither flag ⇒ escaped. Win ⇒ carries `$dungeon` loot (combat 1, elite 2, boss 3 rolls; the enemy's own `loot` table is rolled by the combat system through the `loot` op, so it is carried too).
Loss while alive ⇒ dragged out (panic flight, 40–60% lost). Escape ⇒ panic flight (30–50%). `flee` choice ⇒ 30–60%.
Death ⇒ run ends via core health loss check; the delve closes with outcome `died` (all carried loot lost).
If no `combat` op is registered, a fallback might/agility check (DC 10 + enemy level) decides.

Enemy pick: boss rooms = `Dungeon.boss`; otherwise an Enemy (non-named, except elite) within ±2 of target level
`tier*3 − 2 + round(depthFraction*2)` (+2 for elite); nearest level if none.

### Floor generation
`floors = Dungeon.floors` (content: tier I 3 → VI 12+). Rooms per floor: `3 + floor(tier/3)`; the last room of the last
floor is a boss room (content `boss` room matching the dungeon, else synthetic `dg:boss`). Room pool: `minTier ≤ tier ≤ maxTier`
and (`themes` empty OR intersects `[Dungeon.theme, ...roomTags, ...modifiers]`). Kind weights: combat 30, elite 6 (×(1+0.3·floor)),
trap 12, puzzle 8, treasure 10, shrine 6, merchant 4, rest 6, secret 3, event 10; beast_nest ×1.5 combat; at most one rest/merchant/secret
per floor; never an elite as the very first room. Kinds with no templates are skipped except combat/elite (synthetic `dg:combat`, `dg:elite`).
Unused templates are preferred. RNG: `fork({rng: s.seed}, 'dungeon:<id>:<visit>')` — deterministic per run seed + dungeon + visit; never advances the run RNG.

### Supplies & modifiers (per room revealed)
- Torches: 1 per room (darkness 2); a light capability (`itemTag/spellTag/beastAbility: 'light'`, or an inventory item tagged `light`) saves 1. Short ⇒ −5 sanity, −2 health.
- Food: 1 every 2 rooms (cold: every room). Short ⇒ −5 health, −2 sanity. Each season spent underground also eats a ration (or −5 health/−5 sanity).
- `poison_air`: −3 health unless `breathing` item tag / `purify` spell or beast / `{potion:'antidote'}`.
- `flooded`: −4 stamina unless `swim` (item tag, beast ability) / `water_breathing` spell.
- `heat`: −3 stamina unless `fire_ward` tag / `cold` spell / `frost` beast ability.
- `cursed`: −2 sanity per room, −1 to all checks.
- `darkness` with no light and no torches: −3 to all checks (mod provider `check:*`).
- `anti_magic`: sets flag `anti_magic` during the delve (magic/combat should disable magic options when set).
- `beast_nest`: more combat rooms. Every modifier also sets flag `dungeon_mod:<mod>`; flag `in_dungeon` is set during a delve. Flags the delve set are removed on exit.

### Hooks & providers
- Season hook `dungeons:underground` (600): ration per season underground.
- Post-action `dungeons:watch`: leaving the dungeon location mid-delve (e.g. `travel`) = panic flight (40–60% lost); closes delve on death.
- Deck provider: while delving adds `dungeon`, `dungeon:<id>`.
- Mod provider `dungeons`: check penalties above.
- Combat provider `dungeons:party`: companions as allies (`companion:<npcId>`, stats from max NPC skill) for contexts starting with `dungeon`; after a dungeon fight each downed companion dies with chance 20% (elite 35%, boss 50%) → `NpcRuntime.alive = false`, removed from the party, stat `companionsLost`.
- No check providers, capability providers or odds revealers (room checks use core `oddsView`, so bands/exact come from others' revealers).

### Clears
Clearing the boss room ⇒ outcome `cleared`, all loot banked, `clears[id]++`. First clear: `feat` op with `Dungeon.firstClearFeat`
(if the op is registered), Fame +4×tier, `s.stats.depth_legacy += 5×tier`. Companions who come back gain +3 relation.
Stats: `delves, dungeonRooms, dungeonRoomsCleared, dungeonFightsWon, puzzlesSolved, dungeonsCleared, deepest_floor, companionsLost, delve_<outcome>`.

### `s.sys.dungeons` shape
```ts
{ delve?: { dungeon, location, visit, floor, room, floors: string[][], carriedGold, carried: Effect[][],
            supplies: {torches, food, potions}, party: {companions: string[], beasts: string[]}, modifiers: string[],
            setFlags: string[], scale, startTurn, roomsSeen, light, seenKinds: string[][],
            pending?: { room, kind, enemy?, upkeep: string[], result?: {text, notes, tone, tier?, roll?} } },
  visits: Record<id, number>, clears: Record<id, number>, deepest: Record<id, number /*1-based floor*/>,
  report?: { dungeon, outcome: 'extracted'|'cleared'|'fled'|'died', text, tone, banked: {gold, bundles}, lost: {gold, bundles}, firstClear?, floorReached } }
```

## 2. Content expected from Phase 3
- `dungeon`: `floors` 3 (tier I) … 12+ (tier VI); `theme` is a key matched by room `themes` (e.g. `crypt`, `flooded_mine`, `elven_ruin`, `dragon_lair`, `void_tear`, `sunken_temple`); `roomTags` extra theme keys; `boss` = Enemy id; `loot` = LootTable id; `discovery: 'always'` or `rumor/calamity/chain` (revealed by flag `dungeon:<id>` or `discover` with the dungeon id); collapse with flag `collapsed:<id>`.
- `dungeonRoom`: generic rooms with `themes: []`; themed ones list theme keys. Puzzle rooms: `requirement` + a choice with `id: 'solve'` (the reward). Treasure/secret rooms: use `{op:'loot', table:'$dungeon'}`. Combat rooms need no choices of their own (fight/flee are built in) but may add extras (sneak past etc.). Boss rooms: `kind: 'boss'` with flavor text; the fight uses `Dungeon.boss`.
- `event` with decks `dungeon:<id>`, `dungeon:theme:<theme>`, `dungeon:tag:<tag>` for event rooms (rooms of kind `event` fall back to their own choices if none is eligible).
- `lootTable` per tier: gold, materials, ingredients, tomes, eggs, artifacts, Masterwork (I–III), Unique (III+), Ancient weapons (IV+, mostly bosses/secret rooms).
- Items tagged `light`, `breathing`, `swim`, `fire_ward` (and spell/beast utility tags of the same names) interact with modifiers.
- Feats for first clears (`firstClearFeat`).

## 3. Schema change requests
1. `DungeonRoom` choices are `.min(1)` but combat/boss rooms are fully driven by built-in choices. Request: `choices: z.array(Choice).default([])` for room kinds combat/elite/boss. Workaround: content gives a flavor choice, or synthetic `dg:*` rooms are used.
2. Optional: `EffectOps.supply: { id: 'torches' | 'food' | 'potions'; qty: number }` (Agent J) so events/rooms can grant supplies. Not registered yet; merchant/rest rooms use built-in choices meanwhile.
3. Optional: `Enemy.themes?: string[]` so combat rooms can pick theme-appropriate enemies (currently by level only).

## 4. UI (Phase 5)
- Location screen: list `dungeonsAt(s)` with tier, theme, modifiers, floors, clears/deepest; an Enter sheet with supply steppers (prices, `suggestedSupplies`), eligible companions (max 3), beasts, total cost.
- Delve screen (show exclusively while `inDungeon`): floor x/y, floor map from `delveView().map`, carried gold + items, supplies, party, modifier badges, buttons Advance (shows "descend: 1 slot" at floor end), Extract (when `canExtract`), Retreat, Use potion/ration.
- Room card from `roomView`: title/text, enemy and level, upkeep notes, requirement with options to assign, choices with badges/odds/costs, then result + Continue (`closeRoom`).
- End-of-delve report (`ds.report`): outcome, banked vs lost, first clear banner; then `dismissReport`.

## 5. Integration
- Reads: `s.npcs` / `s.relations` (Close Friend+ via core `relTierOf`), `NpcRuntime.mentor === 'hero'` (apprentices, Agent H), capabilities (`requirementOptions`) for puzzles/modifiers, Enemy/LootTable/Dungeon/DungeonRoom content.
- Writes: flags `in_dungeon`, `anti_magic`, `dungeon_mod:<m>`, `dungeon:<id>`; `NpcRuntime.alive = false` for fallen companions; `s.stats.depth_legacy`; Fame meter; relation +3.
- Calls (guarded): `combat` (L), `feat` (G), `potion` (D, to consume assigned potions).
- For Agent H: companions in dungeon fights are provided as allies by `dungeons:party` — H should not add the same NPCs as allies when `c.context` starts with `dungeon` (or skip NPCs listed in `s.sys.dungeons.delve.party.companions`).
- For B/L: honor flag `anti_magic` by hiding magic combat options.
- Other systems may block their own actions with cond `{ inDungeon: false }` / flag `in_dungeon`.
