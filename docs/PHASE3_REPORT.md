# Phase 3 report — content

18 content agents wrote the world in parallel; the integrator then joined it up. **414 tests pass**, the type check is
clean, the production build works, every content id resolves, and a new real-content playthrough test plays whole
lives for every class and launch race (plus the Undead) in the shipped world.

## What shipped (v1 targets from SPEC §21)

| Content | Shipped | v1 target |
|---|---|---|
| Races | 20 (7 launch, 10 unlockable, 3 Undead) | 7 |
| Backgrounds | 22 | 12 |
| Meta unlocks | 18 | — |
| Spells | 422 (all 30 schools; ranks 1–7, tier 4–5 schools to Master) | 2–3 per rank |
| Martial styles / techniques | 9 / 135 | 8 / 3 per rank |
| Ingredients / recipes / potions | 51 / 44 / 44 | 40 / 40 |
| Materials (7 tiers) / weapon abilities | 11 / 31 | 7 tiers / 25 |
| Weapons (12 ancient) / armour | 49 / 21 | 12 ancient |
| Beasts (5 branching, 4 keystone) / eggs | 49 / 19 | 30 / 12 |
| Items / artifacts | 104 + 15 artifacts | 50 / 15 |
| Guilds / academies | 10 / 6 | 10 |
| Dungeons / room templates / enemies | 9 / 65 / 54 | 8 / 40 |
| Arena fighters / arena events | 20 / 19 (+26 arena-deck events) | 20 |
| Feats / titles | 50 / 34 | 40 |
| Calamities / quest chains | 4 / 16 | 4 / 12 |
| Events | 665 | 25 per city, 15 per wild |
| Named NPCs / contracts | 90 / 112 | 10 / 12 per city |

Events per place: Aldermere 39 · Skaldhold 31 · Lumenhal 31 · Saltmere 31 · Duskhallow 33 · Hammerdeep 28 · towns 22–25 ·
wilds 18–22 · road 30, plus region, chain, dungeon, arena, guild and calamity decks.

## Integration fixes
- **Region pools:** every region's egg and ingredient pools filled from the beasts and alchemy agents' lists.
- **Artifacts:** they now work. A new `artifact` op grants each once and applies its on-gain effects; artifacts sit in
  the inventory, so their modifiers, tags and item conditions apply. Rare/epic ones are in the top loot tables, and the
  4 legendary ones are 1-in-3 rewards from the deepest dungeons' bosses.
- **Wins:** the beasts, smithing and lineage systems awarded win ids that no win path defined; aligned to
  `primordial_bond`, `legendary_forging`, `founder_lineage`.
- **New conditions:** `potion` (owns a potion), `stat` (run statistics). This let `recipe_discovered` trigger on the
  first discovery. **New check sources:** `spellTag`, `techniqueTag`.
- **Reference validation** now also covers item/potion conditions, NPC ids in event selectors and `rel` effects, and
  artifact grants. It caught 5 events that checked for potions as if they were items (fixed).
- **Rules:** blood/necromancy/curse/void spells are dark magic in combat (cost Corruption); the Undead get half from
  ordinary healing (grave salts and rest still work fully); alchemy's beast feed potion counts as beast food;
  gathering, transmuting and running a shop now have per-season XP caps (alchemy XP base raised to keep pacing).
- **Use item** action: rations, grave salts (Undead only) and two cure salves.
- **Long lives:** calamity countdowns slowed. A random player that ignores the calamity now lives to about age 56–65
  (170–200 seasons); stopping it lets a careful character go further.

## Known gaps for Phase 4 (balance) and Phase 5 (UI)
- Dungeon room enemies scale to level 16–20 at tier VI while named enemies stop at level 5; dungeon tiers and combat
  levels need aligning. Rooms pick enemies by level only (no theme field yet).
- No temporary-buff op for potions; no in-dungeon `supply` op.
- Races have no home field; homeland placement is done by start effects (works, but `hero.birthplace` keeps the roll).
- A random player often ends in debt by age ~30 on some seeds; the economy needs a Phase 4 pass.
- Some events grant permanent intel flags (arena) or attributes (fae bargains, once only) — check in Phase 4.
- The dev shell shows raw resource maximums; the real UI is Phase 5. Bundle is 1.8 MB (576 KB gzip); split in Phase 5.
- None of the 16 quest chains has been played start to finish by a scripted player yet.
