# Smithing (Agent E, §8) — NOTES

Files: `index.ts` (ops, run-start, win check), `state.ts` (sys state, gear instances, helpers), `forge.ts` (forge property,
forging, Unique projects, orders, selling, masterpieces, Legendary reforging), `commissions.ts` (NPC smiths, gifts to famous
wielders), `ancient.ts` (awakening, sentient loyalty, calamity blades), `gear.ts` (equipment, combat, mods, capabilities,
checks, conditions). `testkit.ts` is a test-only world; `smithing.test.ts` has 30 tests.

## 1. Public API

### Effect ops
| op | args | behaviour |
|---|---|---|
| `smithXp` | `{ amount, source? }` | Opens track `smithing` if missing; `gainXp(s,'smithing',amount,source ?? 'event', ctx.scale)`. |
| `material` | `{ id, qty? }` | Adds to (or with negative qty removes from) the materials inventory `sys.smithing.materials`. Has `affordable`. |
| `weapon` | `{ id }` | Grants a gear instance from a **weapon or armor** template. Ancient templates start dormant (if `ancient.dormant`) with `loyalty = sentient.loyalty`. |
| `awakenWeapon` | `{ weapon }` | `weapon` = instance uid, template id, or `"*"` (equipped dormant, else first dormant). Ignores `awaken.cond` — the event *is* the ritual. |

### Conditions
- `smithRank: { min? }` — smith rank ≥ min (default 1).
- `weaponGrade: <grade>` — equipped weapon grade index ≥ arg (`common<fine<masterwork<unique<ancient<legendary`; dormant ancients count as ancient).
- `weaponAbility: <abilityId>` — equipped, awake weapon has the ability.

### Actions (category `smithing` / `gear`)
| id | params | slots | notes |
|---|---|---|---|
| `smith_upgrade_forge` | – | 4 | Build (level 0→1, 250g, any town/city) or upgrade at your forge. Levels/costs/ranks in `FORGE_LEVELS` (Forge, Bellows & Hearth, Blast Furnace, Runic Anvil, Beast-fire Hearth [needs fire beast via `beast` cond or flag `beast_fire`], Star Crucible, Void Furnace). |
| `smith_relocate_forge` | – | 4 | Move forge to this town (100g × level). |
| `smith_buy_material` | `{ id, qty? }` | 0 | Needs service `market` or `forge`; tier ≤ min(3, location tier+1); 6 per material per season (`s.caps['smith:buy:<id>']`). Price `price:buy`. |
| `smith_forge` | `{ kind: 'weapon'\|'armor'\|'tool', template, material }` | 2 | fatigue `smith:forge`. Common/fine/masterwork patterns (rank 1/2/3), armor & barding, or a `kind:'tool'` item (climbing gear, lockpicks…). Uses 2/3/1 material + 10 heat. Check DC 8+2·tier+2·gradeIdx: crit superb, success normal, partial flawed, fail = materials lost. XP source `forge`. |
| `smith_start_unique` | `{ kind?, base, material, catalysts?: string[≤2], name? }` | 1 | **Blacksmith only** (class powerSystem `smithing` or flag `unique_smith`), Journeyman+. 3 material + catalysts consumed + 20 heat. Creates `project` with `need = 4+2·tier` work and `minSeasons = 1+⌊tier/2⌋`. |
| `smith_work` | `{ slots?: 1..4 }` (default 4) | 1–4 | fatigue `smith:work`. Work = slots × (1 + 0.25 × spare forge levels). XP `forge`. |
| `smith_abandon_unique` | – | 0 | Drops the project. |
| `smith_sell` | `{ uid }` | 1 | fatigue `smith:sell`. Price = value × 0.4 × 0.7^glut × ctx.scale, `price:sell`. Each sale adds 1 glut to the location; glut decays 0.5/season. |
| `smith_take_order` | – | 4 | fatigue `smith:order`. Season of commissioned work: pay 25×(rank+1)×(1+0.1·locTier)×scale, stock cost 35% of base pay unscaled, 15 heat, XP `order`. |
| `smith_masterpiece` | `{ uid }` | 2 | Only when the smithing track is `ready` (breakthrough). At service `guild`/`forge`. Your own non-flawed work, masterwork+ (unique+ for rank 5+). DC 10+2·targetRank − bonuses (Phase 4: was 12+2·targetRank). Success → breakthrough + 5 Prestige; fail → core setback. |
| `smith_reforge_legendary` | `{ uid }` | 4 | Master+ (rank 5), forge ≥ 4, flag `great_deed` (consumed on success), Unique/Ancient awake non-cursed weapon, DC 22. Success → Legendary (power ×1.5, value ×3, +1 ability, `reforgedBy:'hero'`, +25 Fame). |
| `smith_awaken` | `{ uid }` | 2 (ritual) / 4 (forge) | Ritual if `Weapon.ancient.awaken.cond` holds; otherwise Expert smith (rank 4) at the forge, 30 heat, DC 18. |
| `smith_commission` | `{ npc, kind, base?, gearKind?, material?, catalysts?, uid?, name? }` | 1 | See commissions below. |
| `smith_give_weapon` | `{ uid, npc }` | 1 | Gift a weapon to an NPC here (+5 rel, +15 for unique+). |
| `smith_equip` | `{ uid }` | 0 | Weapon → weapon slot, armor → its slot. |
| `smith_unequip` | `{ slot }` | 0 | Corrupting weapons refuse. |

### Commissions (§8.3)
NPC smith = any `s.npcs[id]` with `skills.smith > 0`, alive, at the hero's location. Tier test uses `relTier` cond if registered,
else core `relTierOf(relation.value)`.
| kind | tier | NPC skill | gold | seasons | you supply |
|---|---|---|---|---|---|
| masterwork | friend | 2 | 40 + pattern value | 1 | 2 material |
| unique | close_friend | 3 | 150 + 50·tier | 2 | 3 material + ≤2 catalysts |
| awaken | confidant | 4 | 300 | 2 | dormant weapon |
| legendary | sworn_ally | 5 | 800 | 3 | awake Unique/Ancient + flag `great_deed` (consumed; restored on failure) |
One open order per smith. Delivered by season hook; NPC roll = d20 + 2·skill. **Sabotage:** if any other NPC smith is at
relation tier ≤ rival, 20% chance the result drops two tiers (log "tampered").

### Season hooks
- 520 `smithing:upkeep` — glut decay; forge upkeep `4 × level` (mods `upkeep`, `upkeep:forge`). Unpaid → forge cold (no forging) ; 3 unpaid seasons → −1 level.
- 560 `smithing:projects` — finishes the Unique project when work done and min seasons passed (DC 12+2·tier+#catalysts). crit: superb + 3 abilities; success: 2; partial: flawed + 1; fail: 50% cursed (1 + a `tag:'curse'` ability) or ruined (a plain flawed Fine piece). XP source `unique`.
- 565 `smithing:commissions` — deliveries.
- 570 `smithing:wielders` — your weapons (forgedBy/reforgedBy hero) wielded by famous NPCs: Fame masterwork 1 / unique 2 / ancient 2 / legendary 4 per season (cap 6), Prestige = ⌈fame/2⌉. Famous = flag `famous:<npcId>`, role in `champion, hero, knight, noble, monarch, lord, general, legend, echo_legend`, or skills total ≥ 15.
- 580 `smithing:sentient` — equipped awake sentient weapon: if hero Morality and Honor are within 30 of the weapon's → +2 loyalty, else −(gap−30)/15. Loyalty ≤ 0: weapon morality ≤ −30 → `corrupting` (corruption +8/season equipped, +3 owned; refuses unequip; ends when loyalty ≥ 30); otherwise it **abandons** you (removed, flag `abandoned:<tpl>`).
- 870 `smithing:calamity_blades` — equipped awake weapon with `ancient.calamity` matching the run's calamity (or id `*`) applies core `doom` `doomPerSeason` (negative slows).

### Meter hooks
`morality`, `honor`: moving away from the equipped sentient weapon's value costs ⌈Δ/2⌉ loyalty, moving toward it gains ⌊Δ/4⌋.

### Post-action — win path `legendary_blade`
When flag `calamity_averted` or `throne_won` is set while the equipped weapon is `legendary` and `forgedBy === 'hero' || reforgedBy === 'hero'`
→ `endRun(s,'win','legendary_blade')`. (A Legendary reforged by an NPC from a Unique you forged counts; one an NPC made from scratch does not.)

### Run start (order 500)
Class with powerSystem `smithing` → opens track `smithing` at rank 1 (Novice). Forge location = start location if flag `forge` > 0.

### Check provider `smithing`
`rank × 2 + ⌊forgeLevel/2⌋` (null if the hero has no smithing track).

### Capability providers
- `smithRank` → `{id:'smith', bonus: rank − required}`.
- `weaponType` → the equipped weapon of that type (`weapon:<uid>`, bonus ⌊power/5⌋); `martialLevel` requirement read via the `martialLevel` cond if registered. (Martial registers its own style-based provider too.)
- `weaponAbility` → equipped awake weapon with the ability (bonus 2).
- `itemTag` → every inventory item with the tag (`item:<id>`, bonus 1; 2 and system `smithing` for tools you forged well).

### Combat provider `smithing`
- stats: `atk = power × f` with f = 1 if martial (flag `martial_affinity`, mod `martial_affinity`/`weapon:affinity`, or class powerSystem `martial`) or weapon `magical`, else 0.5; dormant weapons ×0.5. `def` = sum of equipped body/head/shield. `spd` dagger +2, greatsword/hammer −1.
- options: one per ability on the equipped awake weapon: `wpn:<abilityId>`, kind = ability `tag` if it is a CombatOption kind else `attack`, power = 0.6 × power × f.
- after: a win gives the sentient weapon +1 loyalty.

### Mod provider `smithing`
Equipped awake weapon's ability mods (scaled by f: add×f, mul→1+(mul−1)×f) + equipped armor abilities' mods.

### Flags written (for other systems)
`weapon_type`, `weapon_grade` (equipped weapon), `barding_def` (equipped barding defense, for the beasts system), `forge` (level), `abandoned:<tpl>`.
### Flags read
`forge`, `unique_smith`, `great_deed`, `calamity_averted`, `throne_won`, `martial_affinity`, `beast_fire`, `famous:<npcId>`, `shrine…` (any `awaken.cond`).

### Progress track
Key `smithing`, power system `smithing` (resource `heat`), ranks 0..7. XP sources used: `forge`, `order`, `unique`, `event` (default for `smithXp`). Breakthroughs via `smith_masterpiece`.

### `s.sys.smithing` shape
```ts
{ materials: Record<matId, number>; gear: GearInst[]; wielded: GearInst[];
  equipped: { weapon?, body?, head?, shield?, barding? };          // uids
  forge: { location?: string; cold: boolean; unpaid: number };
  project?: { id, kind, base, material, catalysts, tags, work, need, minSeasons, started, name? };
  commissions: { id, npc, kind, base?, gearKind?, material?, tags, target?, due, name? }[];
  glut: Record<locationId, number>; tools: itemId[]; forged: number }
GearInst = { uid, tpl, kind:'weapon'|'armor', name, type?, slot?, grade, material?, power, abilities, value, magical,
  quality:'superb'|'normal'|'flawed'|'cursed', forgedBy?, reforgedBy?, ancient?, dormant?, loyalty?, corrupting?, wielder?, judged? }
```
Stats bumped: `unique_weapons`, `legendary_weapons`, `weapons_awakened`.

## 2. Content Phase 3 should write
- `powerSystem` `smithing`: resource `heat` (~regen 20), 8 ranks `Untrained, Novice, Journeyman, Adept, Expert, Master, Grandmaster, Legend-Smith`, `breakthroughAt: [3,5,7]`, sources `forge`, `order`, `unique`, `event` (see testkit for numbers).
- `class` blacksmith: `powerSystem:'smithing'`, resource `heat`, `startEffects: [{ op:'flag', id:'forge', value:1 }]`, `winPath:'legendary_blade'`.
- `winPath` `legendary_blade` (class blacksmith).
- `material` × 7 tiers: iron(1) steel(2) silversteel(3) mithril(4) adamant(5) starmetal(6) dragonbone/void-glass(7), `minRank ≈ tier`, `forgeLevel ≈ tier` (iron/steel 1).
- `weaponAbility` × 25 with `catalysts` tags matching item tags / potion kinds / elements (`fire`, `lightning`, `blood`, `holy`, `beast_part`, `crown`…), `tag` = combat kind (`heal`, `buff`, `control`…) or capability tag; a few with `tag:'curse'` (only roll on cursed results).
- `weapon` base patterns per type at common/fine/masterwork; 12 `ancient` weapons (some sentient with morality/honor/agenda, some `calamity` with ± doomPerSeason, `awaken.cond` for rituals).
- `armor` body/head/shield/barding patterns.
- `item` catalysts (`kind:'catalyst'`, tags) and tools (`kind:'tool'`, tags `climbing_gear`, `lockpicks`, …).
- NPC smiths: `skills: { smith: 1..7 }`; famous NPC roles as listed above.
- Events: `{ op:'flag', id:'great_deed' }` after a great deed done with your weapon; `throne_won` flag when a throne is taken; ancient weapons via `weapon` op in loot/chains; `awakenWeapon` in ritual events; `smithXp` for lessons.

## 3. Schema change requests
1. Optional typed op for forge level instead of the flag convention:
   `forge: { level: number }; // E` in `EffectOps` (currently content uses `{ op:'flag', id:'forge', value: n }`).
2. `Weapon.ancient.sentient` / `WeaponAbility`: no change needed. Optional: `Armor` could accept `type?: 'barding'` – not needed (slot covers it).
3. `CondLeaves`: optional `material: { id: string; qty?: number }  // E` (owned materials). Not registered yet; requesting so events can check stock.

## 4. UI needs (Phase 5)
- **Forge screen**: forge level/name, location, upkeep per season, cold/unpaid status, upgrade button with cost/rank.
- **Materials** list with counts; buy panel (stock left this season, price).
- **Forge panel**: pattern picker (weapon/armor/barding/tool) × material; odds band from `oddsView(forgeCheck(dc))`.
- **Unique work**: base + material + 2 catalyst slots (show which abilities each catalyst favors), name field; progress bar `work/need`, seasons remaining.
- **Arsenal**: gear cards (grade colour, quality badge, power, abilities, value, sell price incl. glut), equip/unequip slots (weapon, body, head, shield, barding), dormant/awake, sentient loyalty bar + agenda, corrupting warning, calamity-tied doom arrow.
- **Commissions**: NPC smith list with tier, skill and what they will make; open orders with due season.
- **Gifts**: weapons in NPC hands, and the Fame they bring.
- Masterpiece button when the breakthrough is ready.

## 5. Integration
- Reads: meters `morality`, `honor` (loyalty), writes `fame`, `prestige`; core `doom` effect; `corruption` resource; class `powerSystem`.
- Optional conds used if registered: `relTier` (H), `martialLevel` (C), `school` (B: spell infusion catalyst `school:<id>` at Adept, or an NPC ally here with `skills['school:<id>'] ≥ 3` and relation > 20), `beast` (F: fire beast for forge level 5).
- Potions as catalysts: possession via the `potion` capability (D), consumption via `potion` op (qty −1).
- Martial (C): reads flag `martial_affinity` and mods `martial_affinity`/`weapon:affinity`; writes `weapon_type` for styles.
- Beasts (F): `barding_def` flag.
- Contracts (I): capabilities `smithRank`, `weaponType`, `weaponAbility`, `itemTag`; contract type `forge` can use `smithXp` + gold.
