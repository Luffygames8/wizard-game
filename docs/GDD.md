# Arcane Life — Game Design Document (v2, roguelite)

> **P0B note:** 'No romance anywhere' below is the old rule. The owner now retains family relationships, marriage, biological children, adoption, apprentices, living predecessors and voluntary succession as long-term design possibilities, **not authorised for implementation now** (CLAUDE.md, `docs/DIRECTION_PLAN.md` D26). Lives start at 10 (D12), no tuition (D9), lifetime accomplishments (D19), selective succession (D13).

> **Superseded in parts.** The owner's later decisions are in `docs/STORY.md` and `docs/DIRECTION_PLAN.md` and win wherever they differ.
> Already in the code (save v12): **the Calamity, its doom clock, story pace and the stagnation resource are removed.** The four former
> Calamities are independent legendary storylines available in every life; finishing one is a legendary accomplishment, not a victory.
> Sections below that describe the doom clock, calamity rolls, "you can lose to the Calamity" or stagnation are historical.
> Decided but not yet in the code: lives starting at 10, optional calling, no tuition, the Fourth Crown.

*GDD = Game Design Document: the single description of what the game is and how it plays, which every
builder (human or agent) works from. Part 1 is the design, in plain language. Part 2 is the technical contract
the build agents follow. Part 3 lists decisions I made where the spec was silent, plus open questions for you.*

Source of truth: "ARCANE LIFE — ROGUELITE REDESIGN SPEC (v2)" (copied to `docs/SPEC.md`), plus your answers recorded in
Part 3. Section marks like **§5** refer to that spec. Where your answers differ from the spec, your answers win.

---

# PART 1 — THE GAME

## 1. The pitch

You live one fantasy life at a time. Each life (a **run**) starts with a character you build or roll, in a world
threatened by a randomly chosen **Calamity** (a lich rising, a void rift, a dragon war…) whose **doom clock**
ticks every season. You have a lifetime (often into your 50s, 60s or beyond) to become someone who matters: an Archmage, a Sword
Saint, a monarch, a Dark Lord, or the person who stops the Calamity.

Most early lives fail. That is the point: every life earns **Legacy**, which unlocks new classes, races,
backgrounds and starting advantages for the next one. Old characters come back as legends, ghosts or villains.

## 2. Design pillars (§1)

1. **Time is the main currency.** Every action takes time (4 time slots per season, 4 seasons per year), and
   you age. Most actions also cost gold, health, stamina, sanity, relationships or risk.
2. **No infinite clicking.** Repeating the same action loses 25% of its value per repeat in a row and builds
   **Stagnation**, which dulls everything you gain. Doing something different bleeds Stagnation off.
   Every XP source also has a **per-season cap**, so no single action can max a system.
3. **Upkeep everywhere.** Beasts eat, apprentices need stipends, guilds charge dues, titles bring obligations,
   your social class has a lifestyle cost, forges and labs need maintenance. Wealth is managed, not hoarded.
4. **You can lose.** Death, madness, corruption, old age, execution, crippling debt, or the Calamity
   completing all end the run.
5. **Partial information.** Risky choices show a rough band ("likely", "risky", "long shot"). Exact odds need
   the right skill, ally or beast: Divination magic, a Tamer's beast-sense, a friend in the fighter's camp.
6. **Nothing is always correct.** Each choice trades one thing for another.
7. **Every meter matters.** Every standing value has at least two ways to raise it, two things it does,
   and one tension with something else.

## 3. A run, start to finish

1. **Create a character** (§2): pick one of three modes.
   - *Preset background*: a complete bundle such as "Orphan of the Docks" or "Smith's Apprentice".
   - *Custom*: race, class, birthplace, family status, upbringing, one talent and one flaw.
     A point budget applies: strong picks cost points and flaws refund them. Any part can be left on Random.
   - *Fully random*: everything is rolled, for +15% Legacy at the end.
2. **The world rolls**: a Calamity with its doom clock, your birthplace, and the NPCs.
   Echoes of your past characters may also appear.
3. **Each season** you spend 4 time slots on actions:
   - explore (draws an event from the local deck)
   - travel, study, train, brew, forge, tame
   - take contracts, delve dungeons, fight or bet in the arena
   - court nobles, teach apprentices, rest
   When a season ends, resources regenerate a little, upkeep is paid, meters drift, the doom clock advances,
   you age, and scheduled events arrive.
4. **The run ends** when you reach a win path or meet a loss condition. Legacy is tallied as an itemized list
   (years survived, discoveries, feats, Fame, depth reached, quest chains, Calamity progress, victory),
   then multiplied by the ascension and random-mode bonuses.
5. **Between runs**, spend Legacy on unlocks and choose the next life.

Target: **long lives.** A character who plays carefully usually reaches age 50+; reckless ones die young.
A full life takes roughly 2–4 hours of play. To keep the long middle moving, systems offer *season-long*
activities (study, train, work a post, run a business) alongside the short ones, and quiet seasons pass quickly.
Calamity clocks are sized for this: roughly 120–200 seasons (30–50 years) at base difficulty, faster with Ascension
and certain world events.

## 4. Classes (§2.2, §2.3)

Five core classes at launch. Each has its own power system and its own class win path.

| Class | Power system | Strong at start | Weak at start | Class win path |
|---|---|---|---|---|
| Wizard | Mana + 30 magic schools | Sanity, Mana, 1–2 schools | Health, martial, 1 beast slot | Archmage of a Tier 4+ school |
| Alchemist | Alchemy (ingredients, toxicity) | Recipes, ingredient lore, gold | Combat, toxicity risk | Philosopher's Stone / Elixir of Life |
| Beast Tamer | Bond | 6 beast slots, a starter beast | Personal combat, food upkeep | Tame a Primordial beast |
| Swordsman | Martial Level + Vigor | Health, Stamina, a style | No magic, low Sanity | Martial Level 10, "Sword Saint" |
| Blacksmith | Smithing | Only class that forges Unique weapons; owns a forge | Mobility (forge upkeep), slow early XP | Forge a Legendary weapon that stops the Calamity or wins a throne |

**Cross-training:** anyone can learn a second discipline through play, but only to a low cap,
for example a Wizard tops out at Martial Level 3.

**Unlockable later** (with Legacy, after the core five are balanced):
Barbarian, Cleric, Paladin, Ranger, Rogue, Bard, Druid, Warlock, Monk. Cleric and Paladin bring a sixth power
system, **Faith**.

## 5. Races (§2.4)

Each race has stat modifiers, one innate trait, beast-slot and magic-affinity modifiers, a lifespan, places where
it is welcome or distrusted, and its own events.

- **Launch (7):** Human, Elf, Dwarf, Orc, Halfling, Beastfolk (feline / lupine / ursine lineages), Dragonkin.
- **Unlockable:** Clanborn, Gnome, Goblin, Giantkin, Tidefolk, Skyfolk, Fae-touched, Hellborn, Forged, Lizardfolk,
  and the **Undead** races (below).
- *Barbarian* is a class; *Clanborn* is the northern culture, so a Clanborn Wizard is possible.
- No names owned by specific games are used.

**Undead and the Underworld (unlock only).** The Undead are a family of unlockable races: **Revenant** (a returned
warrior, martial-leaning), **Wight** (a cold, scholarly dead, magic-leaning) and **Ghoul** (a hungry survivor,
alchemy- and beast-leaning).
- **Where they live:** Undead start in the **Underworld**, a realm under the world with its own cities, laws,
  economy, factions and guilds, including the Necromancers' Pale Court. The Underworld is ruled from the **Bone
  Throne**, the "underworld throne" win path.
- **Surface travel:** Undead may visit the surface only under a **veil** (an item, an Illusion spell or a pact).
  Unveiled, the living world harms them and guards attack.
- **Body rules:** they do not age normally (an enormous lifespan) and cannot use ordinary healing, needing grave
  salts and necromantic rites instead. Holy places and the Holy Order of Dawn are hostile to them, and
  Morality-good factions distrust them.
- **What they get in exchange:** night bonuses, immunity to poison and disease, and Death-aligned magic.
- **The living:** they can enter the Underworld through the Gate only with a writ, a guide, or death-touched magic.

**Beast slots (§2.5):**
- Beast Tamer has 6; everyone else has 1.
- Modifiers: Beastfolk +1, Ranger +2, Druid +1, a talent +1.
- The hard cap is 6. Keystone beasts, guild ranks, a feat and artifacts can raise your cap toward it.

## 6. Power systems (§4–§9)

All power systems share one framework: ranks, XP sources with per-season caps, **breakthrough trials** at key
ranks, and abilities that work both in combat and outside it.

### Magic (§5)

- **Schools:** 30 schools in 5 tiers, connected by an affinity web (e.g. Earth → Metal → Gravity → Space → Void).
  You can only start a school that connects to one you hold at Adept or above, unless your race, talent or
  background grants it.
- **Ranks:** 8 per school, from Untrained to Archmage. Higher tiers need much more XP and carry more backlash risk.
- **Spells:** each has an out-of-combat use. Blink escapes prison events, Rewind undoes one choice a year,
  Gravity opens sealed ruins.

### Martial (§6)

- **Martial Level:** 1–10 (Trainee → Sword Saint).
- **Styles:** tied to weapon types, each with its own techniques.
- **Breakthroughs:** at levels 3, 5, 7, 9 and 10.
- **Honor:** gates certain masters and styles. Dishonorable techniques are faster but close those doors.

### Alchemy (§7)

- **Ingredients:** each carries properties such as Heat, Vital or Toxic.
- **Discovery:** you find new recipes by **experimenting**, which can explode, poison you or surprise you.
- **Toxicity:** drinking potions builds it up.
- **Products:** potions are how non-wizards get magic. You can sell them, run an apothecary or brew illegal goods.

### Smithing (§8)

- **Weapon grades:** Common → Fine → Masterwork → Unique → Ancient → Legendary.
- **Unique weapons:** only Blacksmiths forge them, using base weapon + material + catalysts, and the catalysts bias
  which special abilities roll.
- **Commissions for other classes:** you need a smith NPC's friendship.
  Friend = Masterwork, Close Friend = Unique, Confidant = awaken an Ancient weapon, Sworn Ally = Legendary.
- **Ancient weapons:** found, not made. They are often dormant and sometimes sentient, with their own morality and agenda.

### Beasts (§9)

- **Rarities:** seven, from Common to Primordial.
- **Taming:** needs an affinity match, an item, spell or potion, and a bond check.
- **Eggs:** need incubation conditions over several seasons.
- **Bond 1–5:** drives evolution, which sometimes branches by your Morality.
- **Upkeep:** food every season. A starving beast loses loyalty and may flee.
- **Uses:** beasts scout, carry, fly, dig and guard, and can fight in arena pits.

## 7. Institutions and places

- **Academies (§10):** open at any age.
  - Getting in: an entrance exam; tuition, scholarships, sponsors or rejection.
  - Study: courses compete for your time slots.
  - Credits: you can fail exams, land on probation or be expelled; you graduate with enough credits.
  - Dropping out is allowed: you save time but lose Prestige.
- **Guilds (§16):** 10 guilds, one main membership, ranks 1–6.
  - Membership brings dues, guild-only contracts, shops and trainers.
  - Guild politics include elections and guild wars.
  - At rank 6 you can lead the guild, or seize it by force.
- **Contracts (§17):** each lists required *capabilities* that any of your power systems can fill.
  - Example: "Earth Adept OR Martial Level 4 with a pick style, plus any light source."
  - You choose which school, style, potion, beast, ally or item covers each requirement.
  - Any school you hold at the required rank counts, which fixes v1's "only your latest school" bug.
- **Dungeons (§18):** tiers I–VI.
  - Floors are built from room decks: combat, trap, puzzle, shrine, merchant, secret, boss.
  - Supplies run down as you go.
  - Loot is *carried* until you extract, so push your luck or leave.
  - First clears give feats; repeat clears give less.
- **Colosseum (§19):**
  - **Betting** has a house margin, so blind bets lose money. Scouting, Divination or a friend in the camp
    gives you an edge. Fixing a fight is a crime.
  - **Fighting** runs through Bronze → Silver → Gold → Champion brackets, plus beast pits, death matches and
    crowd favor.

## 8. Standing (§11–§15)

Twelve meters run at once. Every one has at least two sources, two uses and one tension (this is enforced by tests).

| Meter | Range | Raised by | Used for | Tension |
|---|---|---|---|---|
| **Fame** | 0+ (slow decay) | Feats, arena wins, public deeds, famous apprentices and weapons | Titles, contracts, crowd favor, recruits | Assassins, rivals and bounty hunters can find you |
| **Honor** | −100…100 | Keeping oaths, fair duels, finishing contracts, sparing foes | Martial masters, knightly orders, duels, noble trust | Dishonor is often faster or richer |
| **Prestige** | 0+ (barely decays) | Mastery, degrees, masterpieces, titles, owning an academy | Academy entry, mentors, court, licenses | Upkeep (galas, patronage); scandals |
| **Infamy** | 0–100 | Crimes, cruelty, villain contracts | Intimidation, underworld, villain path | Guards, bounty hunters, closed honorable paths |
| **Morality** | −100…100 (partly hidden) | Deeds; hidden deeds count publicly only if witnessed | Faction attitudes, beast evolution, weapon loyalty | Mismatch with reputation can be exposed |
| **Piety** | per deity, 0–100 | Worship, temple service, holy contracts | Blessings, healing, sanctuary, Faith power | Rival churches; tithes |
| **Influence** | spendable | Titles, land, academies, apprentices, guild rank, allies | Licenses, pardons, votes, wars, armies vs the Calamity | Worthless if hoarded |
| **Noble Rank** | Commoner → Knight → Baron → Count → Duke → Royal → Monarch | Royal grants, adoption into a house, conquest | Land, taxes, decrees, levies | Obligations, intrigue, assassination |
| **Social Class** | Destitute → Peasant → Commoner → Burgher → Gentry → Noble → Royal | Wealth, property, lifestyle, guild rank | Who talks to you, prices, events | Lifestyle upkeep; falling costs Prestige |
| **Reputation** | per region/faction, −100…100 | Deeds there, work for them | Prices, guards, licenses, allies | Helping one faction hurts its rival |
| **Guild Rank** | per guild, 1–6 | Guild contracts, feats, trials | Services, Influence, leadership | Dues, duties, rival guilds |
| **Legacy** | across runs | Feats, depth, win paths, years survived | Meta unlocks | Banked only at the end of a life |

**Feats and titles (§12).**
- Feats grant Fame by tier: Minor 5, Notable 15, Great 40, Legendary 100.
- Titles need Fame *and* feats. Wanderer → Adventurer (50) → **Seasoned Adventurer (200 Fame + 3 Great feats)**
  → Hero or Infamous (500 + 1 Legendary; Hero or Infamous decided by Morality) → Legend (1,200 + 3 Legendary).
- Each class has its own parallel title track.

**Relationships (§13).** Tiers unlock real actions:

| Tier | Unlocks |
|---|---|
| Acquaintance | Trade, rumors |
| Friend | Sparring, small loans, contract partners |
| Close Friend | Companion, introductions, vouching |
| Confidant | Teaching, shelter, secrets |
| Sworn Ally | Fights to the death, inherits your beasts and apprentices |

The negative tiers (Wary → Nemesis) bring duel challenges, sabotage, reported crimes and assassins.
Relationships decay if neglected, and betrayal is possible. **No romance anywhere.**

**Apprentices (§14):** take them at Expert level, teach them, send them out, and they take apprentices of their own,
growing a lineage tree. A 3-generation tree is a win path.

**Nobility (§15):** each rank brings Influence, land and obligations. Court decrees change laws, prices and events.
A Monarch can declare war, rally kingdoms against the Calamity, or rule as a tyrant.

## 9. Events (§20)

- **Decks, not lists.** Every place has an event deck.
- **Drawing.** Exploring draws from every eligible event, filtered by conditions (class, school, beast, Honor,
  season, time of day, Calamity stage, past choices…) and weighted by rarity. Recently seen events are suppressed.
- **Choices.** Events have 1–6 choices, and some appear only for a matching class, school, style, beast, item,
  ally or title.
- **Odds.** Checks show their odds before you commit.
- **Chains.** Choices can start multi-part **chains** that continue in later seasons or other cities.
- **Class events.** Every class has class-specific events in every city.

## 10. Losing and winning (§3)

**You lose if:**
- you die
- you reach old age first
- you are executed or imprisoned for life
- Corruption reaches 100 (you come back as a villain in future runs)
- Sanity reaches 0
- the Calamity completes
- you default on your debts

**You win by any one of:**
- stopping the Calamity
- founding an order with a 3-generation lineage
- taking a throne (or the underworld throne)
- becoming the Dark Lord
- retiring as undefeated Grand Champion
- your class path

Dying after a win still counts.

## 11. Meta progression (§3)

- **Legacy buys unlocks:** classes, races, backgrounds, starting relics, talent rerolls, regions, Calamities,
  guild charters, rare eggs, ancient weapons in the loot pool, starting recipes and codex entries.
- **Echoes:** past characters return as legends (if they won), ghosts (if they fell) or villains (if corrupted or
  a Dark Lord).
- **Heir option:** start as a student of an academy or smithy a past character founded. This is a small bonus,
  never a family link.
- **Ascension 1–10:** opens after your first win. Each level adds difficulty (the doom clock is 6% shorter per
  level, with more modifiers to come) and +15% Legacy.

## 12. Content plan (§21)

v1 must be fully playable and balanced before attempting "Full".

| Content | v1 | Full |
|---|---|---|
| Classes | 5 core | 5 core + 9 unlockable |
| Races | 7 | 18 |
| Backgrounds | 12 | 25+ |
| Magic schools | 30 | 30 |
| Spells | 2–3 per rank (T4–5 only up to Master) | 3–5 per rank |
| Martial styles | 8 | 15+ |
| Techniques | 3 per style rank | 5 per style rank |
| Alchemy recipes | 40 | 100+ |
| Ingredients | 40 | 80+ |
| Smithing materials | 7 tiers | 7 tiers + exotic |
| Weapon abilities | 25 | 60+ |
| Ancient weapons | 12 | 30+ |
| Beasts | 30 (5 with evolution branches) | 60+ (10+ branches) |
| Keystone beasts | 4 | 10 |
| Egg types | 12 | 25+ |
| Items | 50 | 80+ |
| Artifacts | 15 | 30+ |
| Dungeons | 8 (tiers I–VI) | 20+ |
| Dungeon room templates | 40 | 120+ |
| Named arena fighters | 20 | 50+ |
| Events per city | 25 | 40+ |
| Events per wild area or dungeon | 15 | 30+ |
| Named NPCs per city | 10 | 15+ |
| Contracts per city | 12 | 20+ |
| Feats | 40 | 80+ |
| Guilds | 10 | 10 |
| Calamities | 4 | 7+ |
| Quest chains | 12 | 25+ |
| Deities | 4 | 8 |

## 13. Balance targets (Phase 4)

A headless simulator plays 1,000 seeded runs per bot. The targets:

- **Single-minded bots:** none of the greedy-gold, pure-study, combat-heavy, social or gambler bots wins more than
  30% of runs.
- **Random bot:** loses more than 85% of runs.
- **Sensible mixed bot:** each class's bot wins 20–35% of first runs (no unlocks), more with unlocks.
- **Class spread:** no class is more than 8 percentage points from the average win rate.
- **Repetition:** no action has positive expected value when repeated more than 4 times in a row.
- **Arena betting:** negative expected value blind; at most slightly positive with an information edge.

## 14. Definition of done (§22)

- The balance targets above are met.
- Careful characters commonly reach age 50+; a full life takes roughly 2–4 hours; early runs usually fail.
- Two seeds clearly differ: Calamity, events, NPCs, beasts, dungeons, arena cards and contracts.
- Two classes play differently from the first hour.
- Every system is visible on mobile and affects at least two others.
- Every meter keeps its two-sources, two-uses and one-tension rule in normal play.

---

# PART 2 — TECHNICAL CONTRACT (for build agents)

## 15. Stack and layout

Vite + React + TypeScript PWA (offline, installable), all art as SVG, zod for content schemas, vitest for tests.

```
docs/GDD.md                 this file
src/data/schemas.ts         every content type (zod) + EffectOps / CondLeaves unions      [foundation-owned]
src/data/**/*.content.ts    content files: export default content('<type>', [...])        [Phase 3]
src/core/                   engine core                                                  [foundation-owned]
src/systems/<name>/         one folder per Phase 2 agent, exports install()               [Phase 2]
src/ui/                     temporary dev shell (Phase 5 builds the real UI; v1 art is on the `v1-classic` branch)
```

## 16. Core engine (built in Phase 1)

| Module | What it does |
|---|---|
| `rng.ts` | Seeded mulberry32. Its state lives in the save, so the same seed and choices replay identically. |
| `state.ts` | `RunState`: one plain-JSON object for a whole life. Systems keep private data in `s.sys[name]`. |
| `registry.ts` | The only plug-in point. Registers effects, conditions, actions, season hooks, check providers, odds revealers, loss checks, modifier providers, run-start hooks, deck providers, meter hooks, and the NPC resolver. |
| `db.ts` | Content store and validator: schema, duplicate ids, unknown effect ops and condition keys (with argument schemas), and cross-references (regions, two-way roads, spell schools…). |
| `boot.ts` | Auto-discovers `src/systems/*/index.ts` and `src/data/**/*.content.ts`, so agents never edit a shared index. |
| `conditions.ts` / `effects.ts` | Evaluate conditions and apply effects; check costs for affordability. |
| `mods.ts` | Passive modifiers from race, lineage, background, talent, flaw, injuries, items and system providers. Targets look like `attr:might`, `res:health:max`, `xp:school:fire`, `check:*`, `meter:fame`, `doom:rate`. |
| `meters.ts` | The generic meter framework: range, ladders, keyed meters (`$region`), decay, threshold announcements, peak tracking, hooks. |
| `clock.ts` | 4 slots per season. A season tick runs hooks in order: regen 100, meter decay 200, stagnation 300, debt 400, systems ~500, calamity 900, schedule 940, aging 950, event queue 990. |
| `actions.ts` | Action resolution: availability, time cost, repeat curve [1, .75, .5, .25, .1] × stagnation, `capped()` per-season XP caps, post-action hooks, loss checks. |
| `checks.ts` | d20 + best source bonus vs DC. Tiers: crit (natural 20 or DC+10), success, partial (DC−4), fail; a natural 1 drops one tier. Exact tier odds; banded unless a revealer grants exact. |
| `events.ts` | Deck building, eligibility (decks, conditions, once, cooldown, NPC availability), rarity weights (chains ×3, repeated kind ×½), choice views (show / enable / cost / odds), resolution, chains, scheduling, queue. |
| `run.ts` | Creation (3 modes, point budget, unlock gating), birthplace, calamity roll (ascension-scaled), echoes, heir, loss checks, itemized Legacy, `endRun`. |
| `meta.ts` | Meta state under its own storage key: Legacy, unlocks, run history (echo records), codex, ascension; `recordRun` credits each run exactly once. |
| `save.ts` | Storage adapter (localStorage or in-memory), 3 slots + autosave, versioned save files with a migration table, export/import text codes. |

| `capabilities.ts` | §17 capability matching. Each system registers providers that list every qualifying school, style, potion, beast, ally or item. Contracts and puzzles accept any of them. |
| `progress.ts` | The shared power-system framework (§4): ranks, XP curve, per-source season caps, cross-training caps, breakthrough gating. Used by every power system. |
| `combat.ts` | Combat API. Systems contribute stats, tactical options, allies (beasts, companions) and after-fight hooks; Agent L's resolver consumes them. |

Core content shipped in Phase 1: the 12 standing meters (`src/data/meters/standing.content.ts`).

## 17. How a system plugs in (Phase 2)

```ts
// src/systems/magic/index.ts
import { registerEffect, registerCondition, registerCheckProvider } from '../../core';
import { z } from 'zod';
export function install() {
  registerEffect('schoolXp', (s, e, ctx) => { /* … uses capped(), ctx.scale, sys(s,'magic',init) */ },
    { owner: 'magic', schema: z.object({ op: z.literal('schoolXp'), school: z.string(), amount: z.number(), source: z.string().optional() }) });
  registerCondition('school', (s, a) => /* … */ true, { owner: 'magic', schema: z.object({ id: z.string(), rank: z.number().optional() }) });
  registerCheckProvider('school', (s, src) => /* bonus or null */ null);
}
```

Ownership by agent: see `src/systems/README.md`. Every system op and condition is already declared in
`schemas.ts`, tagged with its owning agent letter.

## 18. Tests and commands

- `npm test`: unit tests. The Phase 1 core has 51, covering RNG determinism and replay, creation modes and budget,
  conditions, effects, modifiers, meters, clock, diminishing returns, caps, checks and odds, events (filters,
  once/cooldown, chains, scheduling), every loss condition, Legacy, meta, heirs, save round-trips and validator errors.
- `npm run typecheck`, `npm run build`.

---

# PART 3 — DECISIONS & OPEN QUESTIONS

## Decisions I made where the spec was silent (easy to change)

1. **Time grain:** 4 action slots per season (dawn, day, dusk, night). Runs start at age 16, in spring.
2. **Debt:** 10% interest per season. A warning after 4 overdue seasons; default (loss) at 6. Repaying at least a
   quarter of the debt buys time.
3. **Old age:** the risk of death starts at 85% of your race's lifespan and climbs from there.
4. **Checks:** an attribute's bonus is half its value. Systems supply bigger bonuses (e.g. school rank).
5. **Stagnation:** repeating an activity raises it by 5 × the number of repeats; switching activity halves it.
   A season with 3+ different activities lowers it further, and a monotonous one raises it.
   At 100 it halves all scaled gains.
6. **Custom budget:** 10 points. Attributes cost 1 point each, at most +3 per attribute.
7. **Echoes:** up to 2 past characters each run, each with a 60% chance to appear.
8. **Corruption 100** marks you as a villain echo for future runs.
9. **Odds are words**, your choice: "certain", "likely", "even", "risky", "long shot". With the right skill, ally or beast
   (Divination, beast-sense, a friend in the fighter's camp) you see the exact percentage.
10. **Classic mode is retired**, your choice. The v1 game is deleted from the v2 code. Its code and art stay on the
   `v1-classic` branch so Phase 5 can reuse the art.

## Your answers (recorded)

1. **Undead:** unlock-only. I designed the Underworld myself (see §5 "Undead and the Underworld").
2. **Classic mode:** removed.
3. **Run length:** longer. Characters should be able to reach 50+; Calamity clocks are 120–200 seasons.
4. **Odds:** shown as words.
5. **Phase 2:** approved.
