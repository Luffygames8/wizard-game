# Standing system (Agent G): §11 meters, §12 feats & titles, §15 noble rank & royalty

Files: `index.ts` (install), `state.ts` (sys state, helpers), `feats.ts` (feats/titles), `noble.ts` (ranks, income,
obligations, decrees, Monarch), `meters.ts` (the gameplay of every standing meter), `law.ts` (arrests), `view.ts` (UI
summary), `testWorld.ts` (test world). Content is in `src/data/standing/`: `titles`, `noble`, `decrees`, `feats` (7 examples), `law`
(arrest, trial, prison and execution events), and `witness.ts` (a helper for content authors, not a content file).
Tests: `feats.test.ts`, `noble.test.ts`, `meters.test.ts` (48 tests).

## 1. Public API

### Effect ops
| op | args | behavior |
|---|---|---|
| `feat` | `{ id }` | Granted once. Fame by tier through `addMeter('fame')`: Minor 5, Notable 15, Great 40, Legendary 100. `Feat.legacy` goes to `s.stats.feat_legacy` **and** to meter `legacy`. Then `rewards` apply. An unknown id is a no-op with a note. |
| `title` | `{ id }` | Grants a title directly. It becomes the active title of its track if its order is ≥ the held one. |
| `nobleRank` | `{ to: rankId }` | Sets meter `noble_rank` to that rank's `order`. It does NOT win the run. |
| `decree` | `{ id }` | Sets flag `decree:<id>`, applies `Decree.effects` once, and keeps `Decree.mods` active while the flag is set. |

### Conditions
- `feat: id`: the feat is held.
- `title: id`: the title was earned, or a higher title on the same track is held.
- `nobleRank: { min: rankId }`: the rank's order is at least that of `min`. A ladder label also works.

### Actions (params)
- **court**
  - `standing:advance_rank` (2 slots): needs a `court` service, plus the next rank's `cond` and `cost`. Reaching Monarch this way is "claiming the throne", not the win.
  - `standing:fulfill_obligation` (levy 1 slot, others 2): levy costs gold 15×rank, or Influence 5×rank if you lack the gold. Court needs a `court` service. Petitions give region Reputation and Honor.
  - `standing:pass_decree {decree}` (1 slot): needs Baron+ and a court. Costs 15 + 5×active decrees in Influence.
  - `standing:repeal_decree {decree}`: costs 10 Influence.
- **crown** (Monarch only)
  - `standing:declare_war {target}` (4 slots, 60 Influence + 200 gold, 4-season cooldown). `target` is a reputation key: a region id or `faction:<id>`. A check decides the result: victory sets `conquered:<target>`, gives Fame, Prestige and gold, and costs Reputation with the target.
  - `standing:mobilize_realm` (2 slots, 80 Influence + 150 gold, 4-season cooldown): doom −max(3, 6% of doomMax).
  - `standing:rule_as_tyrant` (one-time): sets flags `tyrant` and `villain`; Morality −30, Infamy +40, Honor −20; taxes ×2, Influence ×1.5; no arrests; rebellion risk.
  - `standing:coronation` (4 slots, 100 Influence + 500 gold, at court): needs legitimacy, meaning region Reputation ≥ 30, or tyrant with Infamy ≥ 80. Sets flag `throne_won` and wins the run with **`throne`**.
- **society / influence / self**
  - `standing:host_gala` (Burgher+; gold 20 + 10×class): Prestige and Influence, scaled. It also covers that season's Prestige upkeep.
  - `standing:pardon` (needs noble rank or a court; costs 10 + Infamy/5 Influence): Infamy −20×scale and clears `fugitive`.
  - `standing:favor {kind: gold|prestige|reputation|license|block_rival, license?}`: license sets flag `license:<x>`; block_rival sets `rival_blocked` = turn+4.
  - `standing:lie_low` (4 slots): Infamy −12×scale, Fame −5; can clear `fugitive`.
  - `standing:lifestyle {dir: down|up}` (0 slots): down drops one class at half the Prestige penalty and caps auto-rise; up removes the cap.
- **temple** (needs a `temple:<deity>` service; `deity` param optional)
  - `standing:offering` (10 gold, Piety +8×scale).
  - `standing:temple_service` (4 slots, Piety +14, Sanity, a little Morality).
  - `standing:temple_healing` (needs Piety ≥ 25 with that god; heals 50% health, costs 3 Piety).

Every repeatable action has a `fatigueKey` and scales its gains with `ctx.scale`. The anti-grind test covers favors and lie_low.

### Season hooks (order)
- 510 `standing:income`: Influence = rank influence + Prestige/200 ± Honor (+1 at ≥40, −1 at ≤−50), modded by `standing:influence`. Tax = `rank.tax` modded by `standing:tax`, paid as `gold`. Influence above 40 + 40×rank decays 20% a season.
- 520 `standing:obligations`: an obligation (levy/court/petitions) is due within 2 seasons. A miss costs Honor −5 and Influence −5×rank; 3 misses in a row cost one rank and 20 Prestige. If an event `standing_obligation_<kind>` exists, it is queued.
- 530 `standing:prestige`: upkeep of 10/25/60 gold at Prestige 100/300/1000 (`upkeep:prestige`). If unpaid, Prestige slips by max(5, 10%).
- 540 `standing:lifestyle`: upkeep by class `[0,1,3,8,20,45,100]` (`upkeep:lifestyle`).
  - If unpaid: the gold is taken and you drop a class.
  - If paid: you auto-rise once your gold reaches `[0,10,40,150,600,2000,6000]`, reduced 5% per highest guild rank. Noble class needs Baron; Royal class needs Royal rank.
- 550 `standing:piety`: a tithe of 3% of gold (1–30) per deity at Piety ≥ 25. If unpaid, Piety −5.
- 560 `standing:morality`: hidden-Morality exposure. At Morality ≤ −40 with Reputation ≥ 30 and Fame ≥ 50, 8% a season: Reputation −20, Infamy +5, flag `exposed`. A good person with Infamy ≥ 30 may be vindicated instead.
- 570 `standing:law`: arrest check (see below). It queues event `standing_arrest`.
- 580 `standing:grant`: auto-grant feats and titles. The same runs as a post-action hook and at run start (which gives Wanderer).
- 590 `standing:rebellion`: tyrant only. Chance 5% + max(0, −rep)/400. Queues `standing_rebellion` if that event exists; otherwise applies health/Influence/Prestige losses.

### Meter hooks
- **Infamy:** any gain costs 3 Prestige per point (scandal).
- **Reputation `faction:X`:** a gain lowers each of X's rivals by half the gain.
- **Social Class:** a drop costs Prestige (steps × (5 + 3×previous class)); living modestly halves it.
- **Piety:** a gain lowers rival deities by a third of the gain.

### Modifier provider `standing`
- Mods of the active title on each track, and of active decrees.
- Blessing mods from `Deity.blessings` whose Piety threshold is reached.
- `price:buy` ×(1 − regionRep/500) and `price:sell` ×(1 + rep/1000).
- `price:buy` by class `[1.15,1.05,1,1,.97,.95,.9]`.
- Tyrant mods; Count+ gets `standing:arrest` ×0.5.
- New mod targets: `standing:influence`, `standing:tax`, `standing:arrest`, `upkeep:prestige`, `upkeep:lifestyle`, `check:duel|arcana|tame|intimidate`.

### Deck provider keys
- **Fame:** `fame:known` (50), `fame_high` (200), `fame:hunted` (500), `fame:legend` (1200).
- **Infamy:** `infamy:suspect` + `guards` (20), `infamy:wanted` + `bounty` (50), `infamy:dread` (80); `fugitive` (+`bounty`).
- **Honor:** `honor:honorable` (≥40), `honor:oathbreaker` (≤−50).
- **Morality:** `morality:saintly` (≥60), `morality:cruel` (≤−60).
- **Prestige:** `prestige:eminent` (300).
- **Reputation:** `rep:hated` (≤−50), `rep:beloved` (≥70).
- **Social Class:** `class:<0-6>`, `class:low`, `class:high`.
- **Noble Rank:** `noble`, `noble:<rankId>`, the rank's `threatDeck` (`threat:knight` … `threat:monarch`), `court` (Baron+ at a court), `threat:rebellion` (tyrant).
- **Piety:** `devotee:<deity>` (Piety ≥ 25).

### Arrest → trial → prison flow
- Chance per season: (Infamy − 15)/250, +0.15 if `fugitive`.
  - It only happens in a city or town, never to a Monarch, and at most every 2 seasons.
  - Beloved region ×0.5, hated ×1.5, then modded by `standing:arrest`.
  - Sanctuary: 0 inside a temple of a god you hold Piety ≥ 60 with.
- `standing_arrest` offers four choices: go quietly (trial by Infamy band), bribe, call in a favor (Influence), or resist (escape check).
- Trials are minor (DC 12), major (DC 16) and capital (DC 20). The best of Charisma, Honor, Prestige or Influence applies.
- Prisons: short (1 season), long (4 seasons), and life (escape, clemency, or `lose: imprisonment`).
- Execution eve: escape at DC 22 or `{op:'lose', cause:'execution'}`, or a pardon with 40 Influence.
- Serving time is `time` slots with flag `imprisoned` set. While it is set, standing upkeep, obligations and arrests are paused.
- An escape sets `fugitive`, raises Infamy and grants feat `jailbreak`.
- Other systems can start it with `{op:'startEvent', event:'standing_arrest'}`.

### `s.sys.standing`
```ts
{ feats: Record<featId, turn>; titles: Record<titleId, turn>; held: Record<track, titleId>;
  obligation?: { kind: 'levy'|'court'|'petitions'; due: number; created: number }; nextObligation: number; missed: number;
  galaTurn: number; lifestyleCap?: number; lastArrest: number; lastWar: number; lastMobilize: number;
  ledger: Record<string, number> /* last season: influence, tax, patronage, lifestyle, tithe:<d>, influenceLapsed, … */ }
```

### Flags read and written
- **Written:** `decree:<id>`, `law:*`, `royal_tournament`, `tyrant`, `villain`, `throne_won`, `conquered:<key>`, `fugitive`, `imprisoned`, `exposed`, `witnessed`, `license:<x>`, `rival_blocked`.
- **Read:** `obligation_met` (set by an event to fulfill the current obligation; it is consumed).

## 2. Content Phase 3 should write
- **Feats (40+):** use `trigger` for automatic feats. Any condition works; a leaf from an absent system just counts as false. Effect-granted feats (e.g. dungeon `firstClearFeat`) use `{op:'feat'}`.
- **Titles:** the adventurer track and the five class tracks exist. Class titles hold other systems' rank numbers (martialLevel 3/7/10, smithRank/alchemyRank 2/5/7, anySchool rank 3/5/T4 rank 7, beast rarity); tune these.
- **Events on my deck keys:** assassins, rivals and beggars (`fame_high`, `fame:hunted`); bounty hunters (`bounty`); intrigue (`threat:<rank>`); court events (`court`); rebellion (`threat:rebellion`, or an event `standing_rebellion`); rival-church events (`devotee:<d>`).
- **Optional obligation events:** `standing_obligation_levy|court|petitions`. Their fulfilling choice sets flag `obligation_met` and charges its own costs.
- **Hidden deeds:** use `hiddenDeed(morality, witnessChance, {reputation, infamy, honor, fame})` from `data/standing/witness.ts`.
- **Deities** need `blessings` with mods. **Factions** need `rivals`. **Locations** need `court` and `temple:<deity>` services.
- **Decrees** can be added freely. Convention: a one-off decree unflags its own `decree:<id>`; opposed decrees unflag each other.

## 3. Schema change requests
1. `Decree`: add `duration: z.number().optional()` (seasons) and `repeals: z.array(z.string()).default([])`. Reason: today both are done with `unflag` effects inside `effects`.
2. `Title`: add `influence: z.number().default(0)`. Reason: titles pay Influence per season through the `standing:influence` modifier as a workaround.
3. **Legacy double count (core):** the brief asks feats to add `Feat.legacy` to both `stats.feat_legacy` and meter `legacy`. `computeLegacy` counts both (`parts.feats` and `parts.deeds`), so feat Legacy is counted twice. Fix one side in core: either drop `parts.feats`, or I stop writing the meter.

## 4. UI (Phase 5)
`standingView(s)` (exported from index) returns:
- feats and tier counts
- held titles and the next titles with their Fame and feat requirements (and `ready`)
- noble rank: Influence and tax per season, Influence cap, current obligation with due turn, missed count, levy cost, next rank with its cost, legitimacy, throne/tyrant flags
- active decrees and the decree cost
- lifestyle and Prestige upkeep, the gold needed for the next class, the lifestyle cap
- arrest chance (show it as a word band) and fugitive status
- the last season's ledger
- Piety per deity with active blessings

The Standing screen should show each meter with its threshold meaning, plus buttons for the actions above (court actions only at a court, temple actions only at a temple).

## 5. Integration
- **Meters written:** fame, honor, prestige, infamy, morality, piety, influence, noble_rank, social_class, reputation, legacy.
- **Meter read:** guild_rank (eases rising in Social Class).
- **Other:** win path `throne` (content in creation/win_paths); `lose` causes `execution` and `imprisonment`; `doom`. The `martial` check source is used by war.
- Class-track titles use conditions owned by C, E, D, F and B.
