# Beasts & taming (Agent F, §9 + keystones of §2.5)

Files: `index.ts` (install, ops, conds, providers, hooks), `model.ts` (state, cap, bond, evolution), `taming.ts`,
`eggs.ts` (eggs, incubation, hatching, breeding), `upkeep.ts` (season hooks), `actions.ts`, `beasts.test.ts` (24 tests).

## 1. Public API

### Effect ops (zod schemas registered, strict)
| op | args | behaviour |
|---|---|---|
| `beast` | `id, bond?` (1–5) | Grant a tamed beast. If the party is full it goes to `waiting` (accept after releasing one, or refuse; it leaves at season end). |
| `egg` | `id` (`"*"` = roll from current `Region.eggPool`, rarer = less likely) | Add an egg (max 3 incubating; extra eggs are sold for half `value`). |
| `tame` | `beast, dcMod?` | Immediate taming attempt (requirement + check). See taming below. |
| `beastBond` | `amount, beast?` | Bond **points** (not levels; Bond 1→2 needs 20, then 35/55/80). `beast` = uid or def id; omitted = lead beast; `"*"` = all. Source `event`, capped 40 per beast per season. Negative amounts lower bond. |

### Conditions
- `beast: { id?, element?, rarity?, ability? }`: any party beast matching all given fields. `id` also matches earlier forms (evolution history), `element` includes a bred second element, `rarity` means at least this rarity, `ability` matches ability id or `utility` tag and requires the beast to be healthy and loyal (≥20).
- `beastCount: { min?, max? }`: party size (waiting beasts not counted).

### Actions (`category: 'beasts'`; all return `'hidden'` when irrelevant)
| id | params | slots | fatigueKey | notes |
|---|---|---|---|---|
| `feed_beasts` | – | 1 | (once per season) | Uses a `beast_food`-tagged item, or hunts free in `wild` locations. No gold food bill this season, +4 loyalty, care bond/Tamer XP. |
| `train_beast` | `beast?` | 1 | `beast_train` | −5 stamina; 12 bond XP × scale (cap 20/beast/season), Tamer XP `train`. |
| `beast_season` | – | 4 | `beast_season` | Season-long: costs half the food bill extra; 20 bond XP to all (cap 30), loyalty, Tamer XP. Needs slot 0. |
| `tame_beast` | `beast?` | 1 | `tame` | Needs flag `encounter:<beastId>` (set by events; cleared at season end and after an attempt, kept on a partial). −5 stamina. |
| `incubate_eggs` | – | 1 | `incubate` | Tends all eggs: meets every need you can provide now. |
| `breed_beasts` | `a?, b?` (uids/def ids) | 2 | `breed` | Tamer rank ≥4, both Bond ≥3, loyalty ≥50, healthy, 4-season cooldown, 20 gold. |
| `release_beast` | `beast` | 0 | – | Permanent. Records memory. |
| `beast_accept` / `beast_refuse` | `index?` | 0 | – | Handle a waiting beast. |
| `scout_with_beast` | – | 1 | `beast_scout` | Needs a `scout` beast. Flag `scouted:<loc>` = turn → +2 `check:*` here this season; may discover hidden neighbours. |
| `fly_travel` | `to` | 1 | `travel` | Needs a `fly` beast at Bond 2+. Uses core `travel`'s availability and run (one slot whatever the route cost). |

### Taming
DC = `Beast.tame.dc` + rarity (0/2/4/6/9/12/15) + `dcMod`, then −2 affinity match, −6 if you released this beast before (+2 if it fled or went feral),
+4 if angered within 8 seasons, −2 per earlier partial success ("trust", max −6), −2 "calm" if the hero has ≥10 `bond` resource (spent).
- Requirement: if `affinity` or `items` are listed you need at least one match. Affinity matches the class, race or lineage id,
  a school you hold (`school` cond, if B is installed), a party beast's element, or flag `affinity:<x>`. Items match an inventory item (consumed as bait),
  a spell (`spell` cond), a potion (capability `potion`) or a spell tag (capability `spellTag`). `tame.chain` must be `done`.
- Check: `{ using: [{tamer:true},{attr:'charisma'},{attr:'willpower'}], label: 'tame' }`.
- Success/crit: beast joins (crit Bond 2; a released beast comes back at its old bond). Partial: +2 trust. Fail: either angered
  (flag `beast_angered:<id>`, queues event `beast_angered` if it exists) or hurt (−(3+2×rarity) health; epic+ 25% injury `beast_mauled` if defined).
- Tamer XP source `tame`: 15 + 10×rarity.

### Providers
- Check `tamer`: Tamer rank + 2 for Tamer-class heroes (`class.powerSystem === 'bond'`) + 1 if the lead beast is Bond 4+.
- Check `beastAbility`: best healthy beast with that ability: 1 + bond + ⌊rarity/2⌋; `null` if none.
- Capability `beastAbility`: one option per qualifying beast, `id: beast:<uid>`, `bonus: bond + rarity`.
- Odds revealer: exact for `label: 'tame'` checks if Tamer class; exact for any check using `tamer`/`beastAbility` at Tamer rank ≥3 (beast-sense).
- Mod provider `beasts`: `beastSlots +1` per keystone beast in the party; `check:* +2` while scouted here this season.
- Deck provider keys: `beasts` (have any), `beast_egg`, `beast_memory` (released a beast), `beast_feral`, `beast_illegal` (carrying an outlawed beast here).
- Combat provider `beasts`: allies = healthy beasts with loyalty ≥20, strongest 3 (all of them when `context` is `pit`/`arena_pit`).
  Ally id `beast:<uid>`, stats = base × (0.6 + 0.2×bond) × traits (mighty/swift/hardy ×1.15, stunted ×0.8, loyalty<25 ×0.8).
  After: downed beasts are injured 2 seasons (−5 loyalty); in `deadly` fights 30% die. Wins: 10 bond XP (`combat`) each and Tamer XP.
- Run start (500): opens track `tamer` for Tamer-class heroes (Agent A also does; `openTrack` is idempotent).
- Post-action `beasts:primordial`: if flag `tamed_primordial` and winPath `tame_primordial` exists → win.

### Season hooks
- 510 `beasts:cap`: over-cap grace ends → excess flee (lowest loyalty first, keystones last); waiting beasts leave; `encounter:*` flags cleared.
- 520 `beasts:upkeep`: each beast eats `Beast.food` gold (modded `upkeep:beasts`), free if hand-fed. Unfed → hunger+1, loyalty −15×hunger.
  Loyalty 0 → flees, or (hunger ≥3) may turn feral (flag `feral:<id>`). Injury timers tick.
- 530 `beasts:eggs`: incubation (below). 540 `beasts:law`: illegal beasts. 550 `beasts:evolve`: re-check evolutions.

### Eggs
Needs per season. Passive: flag `incubate:<need>` (persistent flags; events should `unflag` them), a party beast of the matching element
(fire→heat, ice→cold, arcane→mana, water→water, shadow→darkness, spirit→moonlight, sound→song), winter→cold.
Tending (`incubate_eggs`) also meets: heat at a `forge` service or with a `heat` item; cold with a `cold` item; mana by spending 5 mana or a `mana` item;
moonlight at night or `moonlight` item; darkness at night, in a dungeon or `darkness` item; water at `port`/`water` service, in the wild or `water` item; song always.
A season counts if ≥ half its needs were met; each unmet need adds 1 neglect. Neglect ≥ max(3, ⌈needs×seasons/2⌉) → the egg dies.
Hatch: weighted `Egg.hatches` filtered by `cond` (bred eggs prefer the parents' lines). Neglect gives a 30%/point chance of a wrong hatch
(another entry, trait `stunted`). Hatchlings start at Bond 1, loyalty 80.
Breeding picks an egg whose `hatches` include the parents' base forms (else one sharing an element). Traits: each parent's traits 50%, its top stat
as `mighty`/`swift`/`hardy` 50%, max 3, never `stunted`; 50% second element from the other parent.

### Bond, Tamer rank, evolution
Bond 1–5 per beast instance (`bondXp`), max 5 for Tamers, else 3 + ⌊Tamer rank/2⌋. Per-beast per-season caps: train 20, care 6, combat 15, scout 8, season 30, event 40;
trait `gentle` ×1.25. Evolution: first `Beast.evolutions` entry with `bond ≤ current` and a passing `cond` (use `meter: morality` for branches).
Tamer XP goes through `gainXp(s, 'tamer', …)`; sources `tame, train, care, hatch, combat, breed, scout, evolve`. Sources missing from the `bond`
power system get a fallback cap (tame 60, train 25, care 8, hatch 40, combat 25, breed 40, scout 12, evolve 50).

### Illegal beasts
Illegal if `Beast.illegalIn` has the region id or `Region.laws.illegalBeasts` has the beast id, its element or `rarity:<r>`.
Each season there: Infamy +1 per illegal beast; 25%/beast chance of guards: flag `illegal_beast:<id>`, then event `beast_guard_inspection` if
it exists, else a fine 15×(rarity+1) gold or confiscation if you cannot pay; region Reputation −3.

### Party cap
`slotCap = min(6, round(modded(s,'beastSlots', hero.beastSlots)))`. Over cap after losing a keystone: flag `beasts_over_cap`, grace until season end.

### `s.sys.beasts` shape (for K and the UI)
```ts
{ party: BeastInst[]; waiting: BeastInst[]; eggs: EggInst[];
  lost: Record<defId, { def, name, bond, turn, how: 'released'|'fled'|'feral'|'died'|'confiscated' }>;
  angered: Record<defId, turn>; trust: Record<defId, number>; fedTurn: number; overCap: number }
BeastInst = { uid, def, name, bond, bondXp, loyalty, hunger, injured, traits, element2?, gotTurn, lastBred?,
  stats: { hp, atk, def, spd },   // always current (bond, traits, loyalty applied)
  history: string[] }
EggInst = { uid, def, gotTurn, progress, neglect, met, traits, parents?, element2? }
```
Arena pits (K): use beasts with `injured <= 0 && loyalty >= 20`, read `stats`; or the combat provider with `context: 'pit'`.

Flags written: `tamed:<id>`, `released:<id>` (= bond), `feral:<id>`, `beast_angered:<id>`, `illegal_beast:<id>`, `tamed_primordial`,
`beasts_over_cap`, `scouted:<loc>`. Read: `encounter:<id>`, `incubate:<need>`, `affinity:<x>`.
Stats: `beastsGained, beastsTamed, tameAttempts, beastsHatched, beastsEvolved, beastsBred, beastsReleased, beastsLost, eggsFound, eggsLost, bondUps, beastScouts`.

## 2. Content expected from Phase 3
- `powerSystem` `bond` (resource `bond`, 8 ranks) with sources `tame, train, care, hatch, combat, breed, scout, evolve`.
- Beasts: `abilities[].utility` tags `scout, carry, fly, detect_lies, dig, guard`; ≥4 `keystone: true`; branches via `cond: { meter: { id: 'morality', min/max } }`.
- Eggs with `hatches` covering base forms (breeding needs them). Region `eggPool`, `laws.illegalBeasts`.
- Items tagged `beast_food`, `heat`, `cold`, `mana`, `moonlight`, `darkness`, `water`; bait items listed in `Beast.tame.items`.
- Events: set `encounter:<beast>` (or use `tame` directly in a choice), decks `beasts`, `beast_egg`, `beast_memory` (cond `flag: released:<id>`),
  `beast_feral`, `beast_illegal`; optional ids `beast_angered`, `beast_guard_inspection`; optional injury `beast_mauled`; winPath `tame_primordial`.

## 3. Schema change requests
None required. Nice to have: `Beast.traits` defaults and a `Beast.tame.potions` field (today potions/spells go in `tame.items`).

## 4. UI needs
Party screen: per beast name/art, rarity, element(s), Bond 1–5 with XP bar, loyalty, hunger, injured, traits, stats, abilities, evolution hint,
release/train buttons; cap `n / slotCap` with keystone badge and over-cap warning. Waiting beasts with accept/refuse. Eggs: needs with met/unmet
this season, progress, neglect vs death threshold. Food bill per season (`upkeep:beasts`). Tame prompt with DC parts and odds (exact for Tamers).
Breeding pair picker. Illegal-beast warning in regions.

## 5. Integration
Reads: core meters `morality` (via conds), `infamy`, `reputation` (writes), `s.res.bond` (calm), `s.res.mana`, `s.res.stamina`, capability
`potion`/`spellTag`, conds `school`/`spell` if registered, core `travel` action, location services `forge`/`port`/`water`.
Writes `beastSlots` modifiers (keystones); Agent A's slot clamp is compatible. Arena (K) already reads `s.sys.beasts.party[].{name, injured, stats}`.
