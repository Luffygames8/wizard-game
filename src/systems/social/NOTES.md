# social/ — Agent H (§13 Relationships, §14 Apprentices & Lineage)

No romance, marriage or family anywhere. Lineage = teacher → student only.

## 1. Public API

### Effect ops
| op | args | behaviour |
|---|---|---|
| `meetNpc` | `{ npc?, role? }` | `npc` = id, `"$npc"`, or a content NPC id (instantiated lazily). Without a usable id, generates an NPC of `role` here. Marks met (tag `met`), lifts a Stranger to Acquaintance (6), sets loyalty, and binds `ctx.npc` if unset so later `$npc` effects hit them. |
| `apprentice` | `{ npc? }` | Takes `npc`/`$npc` as an apprentice (they must know you, rel ≥ 6, and be less skilled than you), or a fresh youngster. Obeys capacity; adds a note if there is no room. |
| `betray` | `{ npc }` | **The NPC betrays the hero**: steals 15% of gold (30% if greedy), −5 Prestige if they were a Confidant+, reports crimes (flag `hunted`) if Infamy ≥ 20, relation → ≤ −45, loyalty 0, tag `betrayed`, leaves the party, debt cleared, apprentice defects, custodian revoked. |

### Conditions
- `relTier { npc?, role?, min }`: `npc` may be `"$npc"`. With `role` (no npc), any living NPC of that role counts. For positive tiers `min` means at least this tier. For negative tiers it means at least this hostile, so `{min:'rival'}` matches rival, enemy or nemesis.
- `apprentices { min? = 1 }`: living, connected **direct** apprentices.

### NPC resolver (`setNpcResolver`)
- `id`: instantiates content NPC if needed; returns only if alive.
- `create: true` → always generates a fresh NPC here matching role/race/faction, relation set to satisfy minRel/maxRel (both → midpoint). Tracked as *transient* and deleted after 12 seasons if you never got a relation with them.
- otherwise filters role/faction/race/here/minRel/maxRel, weighted ×3 toward NPCs at your location. Lineage members are only picked when `minRel` is given.

### Run start
`social:populate` (order 500): instantiates every `npc` content entry (startRel → relation) and generates 3 residents per city, 2 per town (seeded race by region welcome/realm, role by location services, 2 non-contradicting personality traits, values, skills).

Roles: merchant, smith, scholar, knight, priest, thief, guard, noble, adventurer, healer, alchemist, tamer, farmer, sailor, bard, gladiator (+ `apprentice` for recruits).

### Actions (params) — tier gates
All take `{ npc }` unless noted. Unless noted, the NPC must be with you: at your location, a companion, or an un-placed direct apprentice.
| id | gate | effect |
|---|---|---|
| `social_visit` | not Disliked or worse | +rel (scaled, charisma, capped 12/NPC/season), loyalty; meets strangers. fatigue `visit:<npc>` |
| `social_gift` `{npc,gold?=15}` | – | gold → rel (greedy ×1.5), same cap |
| `social_trade` `{npc,item,qty?}` | Acquaintance | sell items at value×(0.6+0.08×tier steps), scaled. fatigue `trade` |
| `social_rumors` | Acquaintance, 4-season CD per NPC | may `discover` a hidden location (more likely in their region and with a closer bond), else schedules an unseen event from deck `rumor` (`rumor:here` events are bound to the NPC's location) |
| `social_spar` | Friend + combat skill, 8 stamina | `martialXp`/`schoolXp`/`styleXp` source **`sparring`** (only if op registered), scaled; fatigue `spar` |
| `social_borrow` `{npc,amount?}` | Friend, no open debt | up to 20+15×steps gold, owe ×1.1; after 8 seasons unpaid −5 rel/season |
| `social_repay` | open debt | pay back, +3 rel |
| `social_companion` / `social_dismiss` | Close Friend; max 2 | travels with you (3 gold/season upkeep), combat ally |
| `social_introduce` | Close Friend + faction, once | `reputation` key `faction:<id>` +10+3×steps |
| `social_vouch` | Close Friend, 8-season CD | flags `vouched`=npc id, `vouch:<npc>`=true; halves your own founding license Influence when the voucher lives in that region |
| `social_learn` | Confidant, they out-rank you | mentor: `learnSchool`/`learnStyle` if needed, then XP source **`mentor`** (2 slots, fatigue `mentor:<npc>`) |
| `social_shelter` | Confidant, flag `hunted` | 4 slots, clears `hunted`, −5 Infamy, costs their loyalty |
| `social_secrets` | Confidant, once | schedules one of their content `events` (or an unseen deck `secret` event), else reveals a hidden location |
| `social_custodian` | Sworn Ally (anywhere) | flag `custodian` = npc id |
| `social_lend_influence` | Sworn Ally, 4-season CD | +5+skill/2 Influence (+5 if noble) |
| `social_duel` `{npc,accept}` | flag `duel_challenge`=npc | accept: d20+2×best combat rank vs 10+2×their skill; decline: −2 Honor |
| `appr_take` `{npc?,track?}` | Expert & capacity, 10 gold | new apprentice |
| `appr_teach` `{npc,season?}` | direct apprentice with you | 1 slot (or `season:true` = 4 slots for 3.5×), fatigue `teach:<npc>` |
| `appr_contract` | direct | away one season: gold + Fame, or wounds/death |
| `appr_guild` | skill ≥ 3 | +1+skill/3 Influence per season |
| `appr_court` | skill ≥ 4, Prestige 20 or noble rank ≥ 1 | +2+skill/2 Influence per season, 3% scandal |
| `appr_arena` | skill ≥ 2 | one season of bouts (Fame, gold, risk) |
| `appr_recall` | placed | back to you |
| `appr_answer` | open challenge | win: +30 loyalty, +Honor; lose: −5 Prestige, they leave |
| `social_found` `{kind,name?}` | Expert, town/city, license | kinds `academy`, `dojo`, `college`, `smithy_school`, `order`. 4 slots. Influence 8×(wealth+tier), ×2 in a capital (court service or tier 5); gold 40×wealth×tier (×1.5 capital); `modded('license:influence')`. Sets flag **`founded`** = name, +10 Prestige |

### Season hooks
520 `social:upkeep`: stipends (4 gold per direct apprentice), institution upkeep (8×tier; 4 unpaid seasons → closes, `founded` removed), debts, companion upkeep.
540 `social:lineage`: placements, growth, sub-apprentices, risks, Influence/Prestige income, win check.
600 `social:decay`: relations untouched for more than 4 seasons drift toward 0 (+side −2/season, or −1 if loyal; −side +1/season, not for vengeful NPCs). Companions never decay.
620 `social:betrayal`: at most one per season. p = (incentive − loyalty)/300, capped at 0.2, only if loyalty < 25 and rel ≥ 6. Incentive comes from greed/ambition/scheming, your gold, Infamy, and `hunted` (the Calamity stage term was removed in v12).
640 `social:hostiles`: Rival 10% → flag `duel_challenge`. Enemy 12% → sabotage (gold), rumors (−3 Prestige, −3 region reputation), or reports crimes (`hunted` if Infamy ≥ 10). Nemesis 8% → assassins (queues event `nemesis_assassins` if it exists; else a `combat` vs enemy `assassin` if both exist; else a sworn companion intercepts or you lose health). 4% → Calamity pact (+3 doom, then +0.25 doom/season). Phase 4: at most one living pact-holder at a time, and pacts add at most 15 per-season doom in a life (`MAX_CALAMITY_PACTS`, `PACT_DOOM_PER_SEASON`, `PACT_DOOM_CAP`).
660 `social:prune`.

### Other hooks
- **Meter hooks** on fame, honor, prestige, infamy, morality, piety, social_class, noble_rank, reputation, guild_rank. NPCs you've met who list the meter in `values` gain rel on a rise; a `"-meter"` entry reverses it. The change is ±5 at most. Reputation only counts if the key is the NPC's region or `faction:<their faction>`. These passive changes don't refresh the decay timer.
- **Deck provider**: `rival`, `rival:<id>`, `enemy`, `enemy:<id>`, `nemesis`, `nemesis:<id>`, `apprentice_challenge`.
- **Capability** `ally {role?, minTier? = 'friend'}` → options `ally:<npcId>`, bonus = best skill/2 + tier steps.
- **Combat provider** `social`: companions are allies `npc:<id>`. Stats come from skills (hp 25+6·martial+3·best, atk 3+2·best+martial, …). Sworn Allies get ×1.25 and the ability `fights_to_death`. After a deadly fight, a downed companion dies 25% of the time (50% for a sworn ally); a won fight gives +2 rel.
- **Odds revealer**: exact odds with a Close Friend+ companion who is a scholar or seer, and on `arena*` checks with a Friend+ gladiator.
- **Mod provider**: an Acquaintance+ merchant, smith or alchemist here gives `price:buy` ×(1−0.03·(steps+1)) and `price:sell` ×(1+…).
- **Post-action** `social:follow`: companions and un-placed direct apprentices move with you; runs the lineage win check.

### Progress tracks read (Expert thresholds, `config.ts`)
`school:*` ≥ 4, `martial` ≥ 5, `smithing`/`smith` ≥ 4, `alchemy` ≥ 4, `tamer` ≥ 4.
- Capacity: 1 + (rank − threshold) for the best track (max 4), +1 per extra Expert track. With an institution it is ×2+1. `modded('apprentices:cap')` applies.

### Lineage
The hero is `"hero"`. Members are NPCs with `mentor` and `generation`, plus `s.sys.social.appr[id]`. Growth each season:
- direct apprentices: talent×2 (+3 if you founded an institution);
- deeper generations: talent×2 + their mentor's skill.

XP per skill point = 40×(skill+1) (Phase 4: was 20). An apprentice's skill is capped at their teacher's rank + 1.
- At skill ≥ 4 a member may take their own apprentices: 5%/season, 8% if founded (Phase 4: was 12% / 18%). Room = 1+(skill−4)/2.
- **Famous** at skill 6: +15/generation Fame, once.
- **Disgraced**: −10/generation Prestige.
- Risks: death 0.3%/season. Corruption 0.2%×(stage+1), ×3 if morality < 0; it disgraces them and severs them at −80. Direct apprentices defect when loyalty < 20 (to a Rival-tier NPC if one exists). Proud or ambitious apprentices who equal your rank challenge you; an unanswered challenge after 4 seasons means they leave and you lose 3 Honor.
- Income per season: Influence + ⌊members/2⌋ (+1 if founded); Prestige + ⌊experts/2⌋ (+1 if founded and you have experts).
- **Win `lineage`** when a connected living member of generation 3 reaches skill `LINEAGE_WIN_SKILL` (4) and the institution has stood `LINEAGE_WIN_MIN_SEASONS` (20) seasons (Phase 4). It also **requires a founded institution**, per §3 "Found an academy or order whose lineage tree reaches 3 generations". Toggle with `LINEAGE_WIN_REQUIRES_FOUNDING`.
- Dead ancestors still connect a branch; a defected link cuts it.
- `lineageTree(s)` returns the UI tree.

### `s.sys.social`
```ts
{ appr: Record<npcId, { track, xp, talent 1-5, affinities[], since, placement?: 'contract'|'guild'|'court'|'arena', placedTurn?,
                        arenaHandled?, famous?, disgraced?, corrupted?, defected?, challenge?: turn, unpaid }>,
  companions: string[], debts: Record<npcId, { amount, since }>, cd: Record<'<what>:<npc>', turn>,
  institution?: { name, kind, location, founded, unpaid }, transient: Record<npcId, turn>, lineageDepth: number }
```
Relations use core `Relation`: loyalty 0..100. Tags: `met`, `apprentice`, `betrayed`, `introduced`, `secret` (`calamity_pact` existed before v12 and is removed on load).

## 2. Content expected from Phase 3
- `npc` entries: set `values` to meter ids, prefixed `-` for meters they dislike. `skills` keys: `school:<id>`, `style:<id>`, `martial`, `smith`, `alchemy`, `tamer`, plus flavour keys (trade, intrigue, faith, stealth…). `events` = their secret / personal event ids, used by `social_secrets`.
- Events in deck `rumor` (`rumor:here` to bind to the NPC's location) and deck `secret`.
- Events for decks `rival:<id>`/`rival`, `enemy`, `nemesis`, `apprentice_challenge`, and the optional event `nemesis_assassins` / enemy `assassin`.
- `winPath` with id **`lineage`**.
- Power-system sources named `sparring` and `mentor` with season caps, for martial/magic/smithing/alchemy.

## 3. Schema change requests
- Make `'*'` meter hooks receive the meter id: `fn(s, prev, next, key, meterId)` in `core/meters.ts`. Workaround: I hook each valued meter by name.
- Optional: `EffectOps.betray` could gain `by?: 'hero'` for the hero betraying an NPC. Today that's `rel` + `meter honor`.

## 4. UI (Phase 5)
- **People** screen: known NPCs with name, role, race, location, tier label (`TIER_NAMES`), value bar −100..100, loyalty, personality, what they value, and what the next tier unlocks (`TIER_UNLOCKS`). Show the action buttons above, with their `why` text when disabled.
- **Party**: companions with their stats.
- **Debts**: what you owe and since when.
- **Lineage** screen: `lineageTree(s)` drawn as a tree of `students` (name, generation, skill, track, status chips: placed, famous, disgraced, corrupted, challenging), plus capacity `capacity(s)`, depth `lineageDepth(s)` against the goal of 3, institution name/upkeep, `licenseCost(s)`, and per-apprentice teach/place/recall/answer buttons.
- Hostile notices: duel challenge (accept/decline), hunted.

## 5. Integration
- Flags written: `founded` (meta heir), `vouched`, `vouch:<npc>`, `custodian`, `hunted`, `duel_challenge`. Flags read: `hunted`, `founded`.
- Meters written: fame, prestige, influence, honor, infamy, reputation (region or `faction:<id>`). Meters read: infamy, prestige, noble_rank.
- Ops called only if registered: `martialXp`, `schoolXp`, `styleXp`, `smithXp`, `alchemyXp`, `learnSchool`, `learnStyle`, `combat`. Core ops used: `discover`, `doom`, `gold`.
- K (arena): an apprentice with `placement === 'arena'` is an entrant. Set `arenaHandled = true` to resolve the bout yourself; otherwise H runs a simple bout.
- I (contracts): use capability `ally`. The option id `ally:<npcId>` names the friend.
- L (combat): ally ids `npc:<id>`; `alliesDown` is read in `after`.
