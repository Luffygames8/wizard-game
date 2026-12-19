# ARCANE LIFE — ROGUELITE REDESIGN SPEC (v2)

> **P0B note:** 'No romance anywhere' below is the old rule. The owner now retains family relationships, marriage, biological children, adoption, apprentices, living predecessors and voluntary succession as long-term design possibilities, **not authorised for implementation now** (CLAUDE.md, `docs/DIRECTION_PLAN.md` D26). Lives start at 10 (D12), no tuition (D9), lifetime accomplishments (D19), selective succession (D13).

Read this whole spec before changing code. This replaces the "click forever to
get ahead" loop with a roguelite where runs can be lost, choices cost something,
and every system feeds several overlapping Standing meters. Keep the existing
tech stack (Vite + React + TS PWA, SVG art, seeded RNG, data-driven content).
Work inside the EXISTING Arcane Life repo. Reuse existing art and UI where
possible; rewrite the game systems.

Section numbers in this document are authoritative. When an agent is told to
"own §N", it owns exactly that section.

---------------------------------------------------------------------------

## 0. HOW TO BUILD THIS (MULTI-AGENT PLAN)

Use subagents. Do the phases in order; agents inside a phase run in parallel.
Each Phase 2 agent owns its own folder under /src/systems/<name>/ and writes
unit tests for it. No agent edits another agent's folder; cross-system needs go
through the shared types in /src/data/schemas.ts and the event engine.

PHASE 1 — Foundation (one agent, sequential)
- Write /docs/GDD.md from this spec.
- Write /src/data/schemas.ts: TypeScript types + validation for every content
  type: Class, Race, Background, PowerSystem, School, Spell, MartialStyle,
  Technique, Recipe, Potion, Ingredient, Material, Weapon, Armor, Item,
  Artifact, Beast, Egg, Guild, Contract, Dungeon, DungeonRoom, ArenaFighter,
  ArenaEvent, Event, EventChain, Feat, Title, NobleRank, Meter, NPC, Location,
  Region, Calamity, Deity, MetaUnlock.
- Build the engine core: game state, season clock, action resolution,
  requirement/condition evaluator, effect applier, seeded RNG, save/load,
  run start/end, meta-progression storage (separate from run saves).
- Build the generic Event engine (§20) that every other system uses.
- Build the generic Meter framework (§11) so every standing value shares one
  implementation (range, decay, thresholds, unlock hooks).

PHASE 2 — Systems (parallel agents)
- Agent A: Character creation, classes, races, backgrounds, power-system
  framework, beast-cap rules (§2, §4)
- Agent B: Magic schools, mastery, breakthroughs, spells, backlash (§5)
- Agent C: Martial arts, martial level, styles, techniques (§6)
- Agent D: Alchemy: brewing, recipes, toxicity, transmutation (§7)
- Agent E: Smithing, materials, unique weapons, ancient weapons (§8)
- Agent F: Beasts, taming, eggs, party, bond & evolution (§9)
- Agent G: Standing meters, feats, titles, noble rank & royalty (§11, §12, §15)
- Agent H: Relationships, NPC simulation, apprentices & lineage tree (§13, §14)
- Agent I: Academy, guilds, contracts/work (§10, §16, §17)
- Agent J: Dungeons (§18)
- Agent K: Colosseum & gambling (§19)
- Agent L: Combat resolver (auto-battle with tactical pre-choices; uses spells,
  techniques, potions, weapons, beasts, allies) + death/injury rules (§3)

PHASE 3 — Content (parallel agents, data files only, no engine edits)
- One agent per region: locations, events, NPCs, contracts.
- One agent each for: spells; martial styles & techniques; recipes &
  ingredients; materials, weapons & ancient weapons; beasts & eggs; dungeons;
  arena fighters & arena events; feats & titles; guilds; races & backgrounds.
- Every data file must pass the schema validator. Hit the v1 targets in §21.

PHASE 4 — Balance (one agent)
- Headless simulator: 1,000 seeded runs per bot strategy. Bots: greedy-gold,
  pure-study, combat-heavy, social, gambler, random, and one "sensible mixed"
  bot per class.
- Targets:
  - No single-minded strategy (greedy-gold, pure-study, combat-heavy, social,
    gambler) wins more than 30% of runs.
  - Random bot loses more than 85% of runs.
  - Each class's sensible mixed bot wins 20–35% of early runs (no meta
    unlocks), rising with meta unlocks.
  - No class's win rate differs from the all-class average by more than
    8 percentage points.
  - No action loop has positive expected value when repeated more than 4
    times in a row.
  - Colosseum betting has negative expected value without an information
    edge (§19) and at most a small positive EV with one.
- Report numbers and tune data files, not engine code.

PHASE 5 — UI/Art polish + QA (two agents)
- Mobile screens for every new system; SVG art for new classes, races,
  beasts, schools, weapons.
- QA agent plays full runs of every class on a 380px viewport, files and
  fixes bugs.

---------------------------------------------------------------------------

## 1. DESIGN PILLARS & ANTI-GRIND RULES

- Every action costs TIME (seasons age you) and usually something else
  (gold, health, stamina, relationships, risk).
- Diminishing returns: repeating the same action consecutively gives -25%
  per repeat and builds "Stagnation"; changing activity resets it.
- Upkeep everywhere: property, beasts (food), apprentices (stipends), guild
  dues, titles (obligations), lifestyle cost by social class (§11), forge and
  lab maintenance. Wealth must be managed, not hoarded.
- Hard resources: Health, Stamina, Gold, Sanity, Corruption, Lifespan, plus
  each class's power resource (§4).
- Information is partial: risky choices show odds only if you have the right
  skill, ally, or beast (e.g. Divination shows exact success chances).
- Nothing is "always correct": each choice trades one resource for another.
- Every meter must matter: each Standing meter (§11) needs at least two
  sources, at least two uses, and at least one tension with another meter.
  A meter that only goes up and only gates things is a bug.

---------------------------------------------------------------------------

## 2. CHARACTER CREATION

### 2.1 Creation modes (player picks one)
1. PRESET BACKGROUND — pick one complete background (e.g. "Orphan of the
   Docks", "Disgraced Noble", "Smith's Apprentice", "Temple Foundling",
   "Nomad Beastherd"). Race, class, upbringing, starting kit and one talent
   come bundled.
2. CUSTOM — pick each part separately: race, class, birthplace (region),
   family status (destitute → noble), upbringing, one talent, one flaw.
   Uses a point budget: strong picks cost points, flaws refund points.
   Any part can be left on "Random" individually.
3. FULLY RANDOM — everything rolled. Grants +15% Legacy at run end, since
   the player accepted a weaker or odd start.

### 2.2 Classes (starting choice)
Five core classes at launch, each with its own power system (§4), starting
stats, starting abilities, and its own class win path (§3).

| Class | Power system | Starting strengths | Starting weaknesses |
|---|---|---|---|
| Wizard | Mana + magic schools (§5) | Sanity, Mana, 1–2 schools at Novice | Low Health, low Martial, 1 beast slot |
| Alchemist | Craft: Alchemy (§7) | Ingredient knowledge, 4 starting recipes, some Gold | Low combat power, toxicity risk |
| Beast Tamer | Bond (§9) | 6 beast slots, 1 starter beast, beast-sense | Low personal combat, high food upkeep |
| Swordsman | Martial arts + Vigor (§6) | Health, Stamina, Martial Level 1, 1 style | No magic access at start, low Sanity |
| Blacksmith | Craft: Smithing (§8) | Only class that forges Unique weapons, starts with a forge | Low mobility (forge upkeep), slow early XP |

Starting stat blocks and abilities live in /src/data/classes/*.ts, not in
engine code. Example shape (tune in Phase 4):
- Wizard: HP 60, Stamina 50, Mana 100, Sanity 70, Martial 0, Beast slots 1.
- Swordsman: HP 110, Stamina 90, Vigor 60, Mana 10, Sanity 50, Beast slots 1.
- Beast Tamer: HP 80, Stamina 70, Bond pool 100, Mana 30, Beast slots 6.
- Alchemist: HP 70, Stamina 60, Mana 40, Sanity 60, Toxicity tolerance 30.
- Blacksmith: HP 100, Stamina 80, Vigor 30, Smithing 1, Beast slots 1.

Cross-training: any class can pick up a SECONDARY discipline through play
(mentor, guild trainer, manual, adventure), but it caps at a low rank
(e.g. Wizard → Martial Level 3; Swordsman → one T1 school at Adept;
anyone → Alchemy Journeyman). Raising the cap needs a rare event or feat.

### 2.3 Additional classes (meta unlocks; see Appendix A for reasoning)
Unlocked with Legacy (§3), not available on the first run. Each reuses an
existing power system or adds one new one (Faith):
- Barbarian — Martial + Rage (Vigor variant); bonus in wilds, penalty in courts.
- Cleric — Faith (new power system tied to a deity, §11 Piety).
- Paladin — Martial + Faith hybrid; Oath mechanic tied to Honor.
- Ranger — Martial (bow styles) + 3 beast slots; tracking and wilds travel.
- Rogue — Martial (dagger styles) + stealth; Shadowhand guild affinity.
- Bard — social class; performance, rumors, inspiration buffs for allies.
- Druid — Nature magic + shapeshifting, 2 beast slots.
- Warlock — magic through a Patron pact: fast power, Corruption cost,
  Patron makes demands.
- Monk — unarmed Martial styles; Sanity resistance.
Do not build all of these for v1. Build the five core classes fully first;
add these one at a time after the Phase 4 balance pass.

### 2.4 Races & lineages
Each race: stat modifiers, one innate trait, beast-slot modifier, magic
affinity modifiers, lifespan, region where it is welcome/distrusted, and
unique events. v1 launch set (7):
- Human — balanced; +1 talent reroll; normal lifespan.
- Elf — long lifespan, Nature/Light affinity, distrusted in dwarf holds.
- Dwarf — Earth/Metal/Runecraft affinity, smithing bonus, poison resistance.
- Orc — Health and Vigor bonus, intimidation, faces prejudice in cities.
- Halfling — luck (better rare-event odds), stealth, small beast affinity.
- Beastfolk (feline/lupine/ursine sub-lineages) — +1 beast slot, keen senses.
- Dragonkin — Dragon magic access, fire resistance, hunted by dragon cults.
Meta-unlock races (see Appendix A):
- Clanborn (northern barbarian peoples — see note below), Gnome, Goblin,
  Giantkin, Tidefolk (sea people), Skyfolk (winged), Fae-touched,
  Hellborn (infernal bloodline), Forged (living construct),
  Revenant (returned dead), Lizardfolk.

Note on "Barbarian": in most fantasy settings barbarian is a class or a
culture, not a species. Ship it as the Barbarian CLASS plus the Clanborn
race/culture (human-like northern clans with cold resistance and a feud
system), so a Clanborn Wizard or an Elf Barbarian are both possible.

Naming rule: do not use names owned by specific games (e.g. D&D's "Tiefling",
"Warforged", "Goliath", "Aarakocra"). Use the generic names above.

### 2.5 Beast-slot rules (party cap)
- Beast Tamer: 6 slots.
- Everyone else: base 1. Modifiers: Beastfolk +1, Ranger +2, Druid +1,
  "Born under the Beast Star" talent +1. Hard cap 6 for everyone.
- Ways to raise slots during a run:
  - KEYSTONE BEASTS: special beasts (found via rare events, dungeon bosses,
    quest chains) that permanently raise the cap by 1 while bonded.
    Releasing or losing one removes the bonus and the excess beasts flee
    or must be released.
  - Beastmasters' Lodge rank 3 and rank 5: +1 each.
  - Feat "Pack Leader" (tame 3 beasts of different elements): +1.
  - Certain artifacts (e.g. Collar of the First Hunt): +1.

---------------------------------------------------------------------------

## 3. RUN STRUCTURE, LOSING, WIN PATHS, META PROGRESSION

A run = one character's life. Each run rolls a CALAMITY (e.g. Lich
Ascendant, Void Rift, Dragon War, Plague of Silence, Usurper King, Beast
Frenzy, Sundered Gods) with a doom clock that advances each season and faster
from certain world events.

LOSS CONDITIONS (run ends):
- Death in combat, dungeon, arena, illness, assassination, failed
  breakthrough or alchemy accident
- Old age before achieving a win path
- Execution or life imprisonment (escape attempts possible, risky)
- Corruption reaches 100 (you become a villain NPC that haunts future runs)
- Sanity reaches 0 (madness ending)
- The Calamity completes before it is stopped
- Debt default spiral (assets seized, then debtor's prison) — gambling debt
  counts
Injuries persist (lost eye, cursed arm, ruined lungs from fumes) and change
options.

WIN PATHS (any one ends the run victoriously; harder = more Legacy):
General:
- Stop the Calamity
- Found an academy or order whose lineage tree reaches 3 generations
- Take a throne (or the underworld throne)
- Become the Dark Lord (villain win: conquer instead of stop the Calamity)
- Become Grand Champion of the Colosseum and retire undefeated
Class win paths (any class can attempt these, but they're easiest for the
matching class):
- Wizard: Archmage of a Tier 4+ school
- Swordsman: reach Martial Level 10 ("Sword Saint")
- Alchemist: create the Philosopher's Stone or the Elixir of Life
- Blacksmith: forge a Legendary weapon that is wielded to stop the Calamity
  or to win a throne
- Beast Tamer: tame a Primordial beast
Dying after a win path still counts.

META PROGRESSION (persists between runs; currency = LEGACY/"Echoes"):
- Earned from feats, depth reached (dungeons, mastery, martial level),
  win paths, and how long you survived.
- Unlocks: classes (§2.3), races (§2.4), backgrounds, starting relics,
  talent rerolls, regions, Calamities, guild charters, rare eggs, ancient
  weapons entering the loot pool, recipes known at start, codex entries.
- "Echoes of the Past": former characters appear later as NPC legends,
  ghosts, or villains; their academy or smithy may still exist; their beast
  may be wild; their unique weapon may turn up as an ancient weapon.
- Heir option: start as a student of an academy or apprentice of a smithy
  you founded (small bonus; never a family/romance link).
- Ascension difficulty levels 1–10 after first win, each adding a modifier.

---------------------------------------------------------------------------

## 4. POWER SYSTEMS (shared framework)

Each class uses one primary power system. All share the same framework:
ranks, XP sources with per-season caps, breakthrough trials, and abilities
with in-combat and out-of-combat uses.

| System | Resource | Ranks | Used by |
|---|---|---|---|
| Magic | Mana | per school: Untrained → Archmage (8) | Wizard, Druid, Warlock |
| Martial | Vigor | Martial Level 1–10, plus per-style mastery | Swordsman, Barbarian, Ranger, Rogue, Monk |
| Alchemy | Ingredients + Toxicity | Alchemy rank: Novice → Grand Alchemist (7) | Alchemist |
| Smithing | Materials + Forge heat | Smith rank: Novice → Legend-Smith (7) | Blacksmith |
| Bond | Bond pool | per beast: Bond 1–5; Tamer rank 1–7 | Beast Tamer (others use Bond lightly) |
| Faith | Devotion | Faith rank 1–7, per deity | Cleric, Paladin (meta unlock) |

Rule: no XP source can raise any system on its own. Each source has a
per-season cap, so a single repeated action can never max a system.

---------------------------------------------------------------------------

## 5. MAGIC: SCHOOLS, TIERS, MASTERY, BREAKTHROUGHS

SCHOOLS BY TIER (higher tier = more XP needed, more backlash risk, rarer
teachers, stronger spells). 30 schools:
- Tier 1 (common): Fire, Water, Earth, Air
- Tier 2: Lightning, Ice, Nature, Light, Shadow, Healing, Illusion, Enchantment
- Tier 3: Metal, Sound, Blood, Necromancy, Summoning, Mind, Divination, Warding
- Tier 4: Gravity, Space, Spirit/Soul, Curse, Runecraft, Dragon (dragonkin
  or dragon-bonded only)
- Tier 5 (mythic): Time, Void, Fate, Creation
(Alchemy moved out of magic and became its own class system, §7. Warding
replaces it in Tier 3.)

Schools connect on an affinity web (e.g. Earth→Metal→Gravity→Space→Void;
Water→Ice→Time; Light→Healing→Spirit→Fate; Shadow→Blood→Necromancy→Curse;
Enchantment→Warding→Runecraft). You can only start a school if you have a
connected school at Adept+ or a talent/race/background that grants it.

MASTERY RANKS (per school):
Untrained → Novice → Apprentice → Adept → Expert → Master → Grandmaster → Archmage
- XP sources: study (low, capped per season), practice (medium, costs mana/
  stamina, risk of backfire), combat use (high), mentor training (high,
  costs relationship + gold), tomes/artifacts (one-time), contracts using
  the school.
- XP needed = base × tier multiplier (T1 ×1, T2 ×1.6, T3 ×2.5, T4 ×4,
  T5 ×7) × rank curve. Talent sets the max reachable rank per tier.
- BREAKTHROUGH TRIAL at each rank from Adept up: a multi-step event (find a
  teacher or forbidden text, gather reagents, survive a trial). Failure:
  injury, mana burn, sanity loss, or corruption; T4–T5 failures can kill.
  Success unlocks the rank's spells.
- Spells: 3–5 per rank per school (fewer for v1, see §21), each with a
  utility use outside combat (e.g. Space: Blink escapes prison events;
  Time: Rewind undoes one choice per year; Gravity: opens sealed ruins).

---------------------------------------------------------------------------

## 6. MARTIAL ARTS & MARTIAL LEVEL (Swordsman and martial classes)

A power system fully separate from mana.

- RESOURCE: Vigor (regenerates with rest and food; drained by techniques).
- MARTIAL LEVEL 1–10: overall body/spirit cultivation. Each level raises
  Health, Stamina, Vigor cap, and lifespan slightly. Named realms:
  1–2 Trainee, 3–4 Blade, 5–6 Veteran, 7–8 Master, 9 Grandmaster,
  10 Sword Saint (or Weapon Saint for other weapons).
- STYLES: schools of fighting tied to a weapon type (sword, greatsword,
  spear, axe, bow, dagger, unarmed). Each style has its own mastery
  (Novice → Master) and 3–5 techniques per mastery rank. Examples:
  Flowing River (counters), Iron Mountain (defense), Gale Step (speed),
  Red Ember (aggression, Health cost), Moonless Edge (assassination;
  Honor cost when used dishonorably).
- XP sources (each capped per season): drills (low), sparring with an NPC
  (medium, needs a Friend+ relationship or a guild hall), real combat
  (high), arena fights (high, §19), master training (high, costs gold +
  relationship, may require Honor), manuals (one-time).
- MARTIAL BREAKTHROUGH at levels 3, 5, 7, 9, 10: a trial event (duel a
  master, survive a dungeon floor alone, meditate through a vision).
  Failure: injury, Vigor loss for seasons, crippling at high levels.
- Techniques have out-of-combat uses (e.g. Gale Step: outrun pursuers;
  Iron Mountain: hold a gate during a raid event; Sword Intent: intimidate
  in social events).
- Honor interaction (§11): some styles and masters only accept students
  above an Honor threshold; dishonorable techniques are faster but lock
  those teachers.
- Weapon affinity: martial characters get the full benefit of unique and
  ancient weapons' special abilities (§8); non-martial classes get a
  reduced version unless the weapon is magical in nature.

---------------------------------------------------------------------------

## 7. ALCHEMY (Alchemist)

- INGREDIENTS: gathered in regions/dungeons (season-dependent), bought,
  harvested from beasts (with Bond cost if your own), or grown in a garden
  property. Each ingredient has properties (e.g. Heat, Vital, Toxic, Lunar,
  Volatile).
- RECIPES: known recipes brew reliably. New recipes are DISCOVERED by
  experimentation: combine properties, roll against Alchemy rank. Failures
  can explode (injury), poison (Toxicity), or make something unexpected.
- PRODUCTS: healing/stamina/mana/vigor potions, buffs, poisons, bombs,
  antidotes, beast feed and evolution catalysts, mutagens, transmutation
  (base metal → precious metal, with risk and legal limits).
- TOXICITY: drinking potions adds Toxicity; high Toxicity causes sickness
  and permanent traits (good or bad). Alchemists have higher tolerance.
- ALCHEMY RANKS: Novice → Journeyman → Adept → Expert → Master →
  Grandmaster → Grand Alchemist. Breakthroughs need rare ingredients and a
  great work (e.g. a cure for a plague contract).
- ECONOMY: sell potions, run an apothecary (property; upkeep; risk of
  inspection), supply guilds and armies. Illegal potions earn more and
  raise Infamy.
- Alchemists supply the whole party: potions are the main way non-wizard
  classes get magical effects.

---------------------------------------------------------------------------

## 8. SMITHING, UNIQUE WEAPONS, ANCIENT WEAPONS (Blacksmith)

### 8.1 Weapon grades
Common → Fine → Masterwork → Unique → Ancient → Legendary
- Common/Fine: bought anywhere.
- Masterwork: bought rarely, or forged by any smith NPC at Friend+.
- UNIQUE: one-of-a-kind, with 1–3 special abilities. Only a Blacksmith can
  forge one.
- ANCIENT: found only (dungeons, ruins, quest chains, Echoes of past runs).
  Often dormant until awakened.
- LEGENDARY: a Unique or Ancient weapon raised to its final form through a
  great deed + a master smith's reforging.

### 8.2 Smithing system (Blacksmith class)
- Smith rank: Novice → Journeyman → Adept → Expert → Master → Grandmaster
  → Legend-Smith. Breakthroughs require a masterpiece judged by a guild.
- MATERIALS by tier: iron → steel → silversteel → mithril → adamant →
  starmetal → dragonbone/void-glass. Higher materials need higher rank and
  better forge.
- FORGE: property with upkeep; upgrades (better heat, runic anvil, beast-
  fire from a fire beast) unlock higher materials.
- FORGING a Unique weapon: choose base weapon + material + up to 2
  catalysts (beast parts, potions, gems, spell infusions from a wizard
  ally). Catalysts bias which special abilities roll. Forging takes
  seasons; quality roll can fail or produce a flawed/cursed weapon.
- Special ability examples: Lifedrinker (heal on hit), Stormcaller
  (lightning on crit), Oathbound (stronger while Honor is high),
  Beastbane (bonus vs beasts; your beasts dislike it), Wardbreaker,
  Echoing (strikes twice in arena duels), Kingmaker (+Influence while
  wielded at court).
- Also forges armor, shields, beast barding, and tools that open
  exploration options (e.g. climbing gear, lockpicks for Rogues).
- Income: commissions from NPCs, guilds, nobles; your weapons wielded by
  famous NPCs raise your Fame and Prestige.

### 8.3 Unique weapons for non-Blacksmiths
Other classes must raise a blacksmith NPC's relationship to commission:
- Friend: Masterwork weapons.
- Close Friend: Unique weapon (you supply materials + catalysts + gold).
- Confidant: reforge/awaken an Ancient weapon.
- Sworn Ally: attempt a Legendary reforging.
Blacksmith NPCs have their own rank, specialty, and personality; a
rival-tier smith may sabotage your commission.

### 8.4 Ancient weapons
- 30+ named ancient weapons with lore, found via dungeons, ruins, artifact
  clue chains, or Calamity events.
- Often DORMANT: need awakening (a smith, a ritual in a specific location,
  a deed that matches the weapon's history).
- Many are SENTIENT or WILLFUL: they have a morality and an agenda; acting
  against it lowers their loyalty and may make them abandon you or
  corrupt you.
- Some are tied to a Calamity: wielding them can speed or slow the doom
  clock.

---------------------------------------------------------------------------

## 9. BEASTS & TAMING

- Rarity tiers: Common, Uncommon, Rare, Epic, Mythic, Legendary, Primordial.
- Party cap: see §2.5 (Beast Tamer 6; others usually 1–2; hard cap 6).
  Releasing one is permanent (it may return later as a wild encounter
  remembering you).
- Taming: requires an affinity match or a specific item/spell/potion, a bond
  check scaled by rarity, and sometimes a quest (feed it, defeat it, earn its
  trust). Failure can injure you or anger the beast. Beast Tamers get
  better odds and see exact odds.
- Eggs: found or bought; need incubation conditions (heat, mana, moonlight)
  over seasons; may hatch wrong or not at all if neglected.
- Breeding (Beast Tamer rank 4+): pair bonded beasts to produce eggs with
  inherited traits.
- Each beast: element, stats, abilities in and out of combat (scout, carry,
  fly travel, detect lies, dig, guard property), Bond level 1–5, Hunger.
  Evolution at Bond thresholds, sometimes branching by your morality.
- Upkeep: food cost per season by tier; starving beasts lose loyalty and can
  turn feral or flee. Some beasts are illegal in certain regions.
- Beasts can fight in the colosseum beast pits (§19).
- KEYSTONE BEASTS raise the party cap (§2.5).

---------------------------------------------------------------------------

## 10. ACADEMY (no arbitrary age caps)

- Several academy types: magic academies, martial schools/dojos, alchemy
  colleges, smithing guild-schools, beast-handling lodges. Each class has at
  least one that fits it.
- Entrance: exam event; difficulty and tuition depend on academy tier and
  your talent/background. Scholarships, sponsors, or rejection possible.
- Any age can enroll. Older students pay more, have fewer social bonuses,
  but get more focused study.
- Graduation needs CREDITS from courses, exams, and one capstone project.
  You can fail exams, be put on probation, or be expelled (cheating,
  dueling, forbidden magic).
- Courses each season compete for limited time slots; rival students,
  professors, and clubs (dueling club, secret society, beast-handling)
  create events and relationships.
- Leaving early is allowed: you become a "Dropout" (cheaper contracts, worse
  guild entry, Prestige penalty, but you keep your time).

---------------------------------------------------------------------------

## 11. STANDING SYSTEMS (multiple meters at once)

All meters use the Meter framework from Phase 1. Each has distinct sources,
uses, and tensions. Show all of them on a "Standing" screen with what each
current value unlocks or blocks.

| Meter | Range | What it measures | Main sources | Main uses / effects | Tension |
|---|---|---|---|---|---|
| FAME | 0–∞ (decays slowly) | How widely you're known, good or bad | Feats, arena wins, public deeds, famous apprentices, weapons you forged | Contract access, crowd favor, titles (§12), recruits | High Fame makes you findable: assassins, rivals, bounty hunters, beggars |
| HONOR | -100..+100 | Whether you keep your word and fight fair | Keeping oaths, fair duels, finishing contracts, sparing foes | Martial masters & knightly orders accept you; duels are accepted; nobles trust deals | Dishonorable choices are often faster or richer |
| PRESTIGE | 0–∞ (barely decays) | Respect from elite institutions: academies, courts, guilds, masters | Mastery ranks, degrees, masterpieces, titles, academy ownership | Academy entry, mentor access, court invitations, licensing | Costs time and money to maintain (galas, patronage); scandals drop it sharply |
| INFAMY | 0–100 | Fear and criminal notoriety | Crimes, cruelty, villain contracts, Dark Lord path | Intimidation, underworld access, Thieves' guild ranks, villain win path | Guards, bounty hunters, Holy Order hostility; locks honorable paths |
| MORALITY | -100..+100 | Your actual good/evil (partly hidden) | Public deeds; hidden deeds only if witnessed | Faction attitudes, beast evolution branches, ancient weapon loyalty | Mismatch with public reputation can be exposed |
| PIETY | per deity, 0–100 | Favor with a god/church | Worship, temple service, holy contracts | Blessings, healing, Faith power (Cleric/Paladin), sanctuary | Other churches and some guilds dislike devotees; tithes cost Gold |
| INFLUENCE | spendable points | Political power you can spend | Each season from titles, academies, apprentices in high places, guild rank, businesses, Confidant allies, land | Licenses, favors, pardons, council votes, wars, blocking rivals, armies vs Calamity | Spending it is the main way to use other meters' value; hoarding gives nothing |
| NOBLE RANK | ladder (§15) | Legal/feudal position | Grants, marriage-free adoption into houses, conquest, royal favor | Land, taxes, decrees, levies | Obligations, intrigue, assassination risk |
| SOCIAL CLASS | Destitute → Peasant → Commoner → Burgher → Gentry → Noble → Royal | Wealth & lifestyle, separate from title | Wealth, property, lifestyle spending, guild rank | Who will talk to you, where you can go, prices, events | LIFESTYLE UPKEEP each season; dropping a class costs Prestige |
| REGIONAL / FACTION REPUTATION | -100..+100 each | How a specific group sees you | Deeds in that region or for that faction | Prices, guards, licenses, ally willingness | Helping one faction usually hurts a rival faction |
| GUILD RANK | 1–6 (§16) | Standing in your guild | Guild contracts, promotion trials | Guild services, Influence | Dues and duties; rival guilds |
| LEGACY | meta currency | Across-run progress (§3) | End of run | Meta unlocks | — |

Notes:
- "Renown" from v1 is merged into FAME (they were the same thing).
- Honor and Morality are deliberately different: an honorable assassin keeps
  his word but is evil; a dishonorable saint lies to save lives.
- Fame and Infamy can both be high at once (a famous villain).
- Each meter should change at least one dialogue, price, or event outcome
  at each threshold so players feel it.

---------------------------------------------------------------------------

## 12. FEATS & TITLES (Seasoned Adventurer by feats, not by time)

Each feat grants FAME and sometimes Prestige, Honor, or a one-time reward.
Feat tiers: Minor (5), Notable (15), Great (40), Legendary (100) Fame.
Adventurer titles unlock at Fame thresholds AND minimum feats:
- Wanderer 0 → Adventurer 50 → Seasoned Adventurer 200 (needs ≥3 Great feats)
  → Hero or Infamous 500 (≥1 Legendary; Hero vs Infamous by Morality)
  → Legend 1,200 (≥3 Legendary)
Class titles run in parallel (e.g. Swordsman: Blade → Sword Master →
Sword Saint; Blacksmith: Journeyman → Mastersmith → Legend-Smith;
Alchemist: Apothecary → Master Alchemist → Grand Alchemist;
Beast Tamer: Handler → Beastmaster → Primordial Warden).
Example feats: clear a Tier IV dungeon; defeat a named monster; break into
Expert in a Tier 3+ school; reach Martial Level 7; forge a Unique weapon
that kills a named monster; discover a new recipe; tame an Epic beast;
reach guild rank 4; save a city from a raid; become colosseum champion;
win the royal tournament; survive the Underworld; awaken an ancient weapon;
train an apprentice to Master; topple a lord.
Titles change NPC dialogue, prices, contract access, and licensing.

---------------------------------------------------------------------------

## 13. RELATIONSHIPS (tiers with real actions)

Positive: Stranger → Acquaintance → Friend → Close Friend → Confidant → Sworn Ally
Negative: Wary → Disliked → Rival → Enemy → Nemesis
Unlocks:
- Acquaintance: trade, ask for rumors
- Friend: train or spar together (shared XP), borrow small gold, invite on
  contracts, Masterwork commissions (smiths)
- Close Friend: join your party as a companion, introduce you to their
  faction, vouch for licenses, Unique weapon commissions (smiths), share
  recipes (alchemists)
- Confidant: teach you their school/style (counts as mentor), shelter you
  when hunted, share secrets that open hidden questlines, awaken ancient
  weapons (smiths)
- Sworn Ally: fight to the death for you, inherit custody of your beasts/
  apprentices if you die, lend their Influence, Legendary reforging (smiths)
Negative tiers: Rivals challenge duels and compete for contracts and arena
brackets; Enemies sabotage businesses, spread rumors, report crimes; a
Nemesis sends assassins and may ally with the Calamity. Relationships decay
if neglected, and betrayal is possible at any tier if loyalty is low and
incentive is high. NPCs care about different meters (a knight values
Honor, a merchant values Social Class, a scholar values Prestige).
No romance anywhere.

---------------------------------------------------------------------------

## 14. APPRENTICES & LINEAGE TREE

- Take apprentices after reaching Expert (or Martial Level 5, Smith rank
  Expert, Alchemy Expert, Tamer rank 4). Count limited by rank and
  academy/school ownership. Each has talent, affinities, personality,
  loyalty, and a class.
- Teach them (costs your time), send them on contracts (earns gold/Fame),
  place them in guilds or courts (earns Influence each season), enter them
  in the colosseum.
- They grow, take their own apprentices → a visible LINEAGE TREE.
  Influence and Prestige income scale with tree size and members' ranks.
- Risks: an apprentice can die, defect to a rival, be corrupted by the
  Calamity, or challenge you. A famous apprentice raises your Fame; a
  disgraced one damages your Prestige.
- Founding an academy, dojo, college, or smithy-school multiplies
  apprentice capacity and Influence, and requires a license (harder in
  wealthier cities, hardest in the capital).

---------------------------------------------------------------------------

## 15. NOBLE RANK & ROYALTY (real effects)

Noble ladder: Commoner → Knight → Baron → Count → Duke → Royal → Monarch
(Knight-Mage, Knight-Blade, etc. by class).
Each rank: + Influence per season, land with taxes, obligations (levy
troops, attend court, answer petitions), and threats (intrigue,
assassination, rebellion, rival houses). Court events let you pass decrees
(lower taxes, ban necromancy, fund academies, legalize or ban gambling,
host a royal tournament) that change region reputation, prices, and which
events can occur. As Monarch you can declare war, mobilize kingdoms against
the Calamity, or rule as a tyrant (villain path).

---------------------------------------------------------------------------

## 16. GUILDS

Join one main guild (others may be hostile). Each has ranks 1–6, dues,
guild-only contracts, shop, trainers, and a guild hall service.
10 guilds: Adventurers' Guild, Mages' Conclave, Blademasters' Hall,
Beastmasters' Lodge, Alchemists' Circle, Smiths' & Runesmiths' Forge,
Merchants' Consortium, Thieves' Shadowhand, Holy Order of Dawn,
Necromancers' Pale Court (underworld).
Rank up via guild contracts + feats + a promotion trial. Guild wars,
politics, and leadership elections happen; at rank 6 you can lead the guild
(big Influence) or take it over by force (Infamy, Honor loss).

---------------------------------------------------------------------------

## 17. WORK & CONTRACTS (fixes the "only latest school" bug)

- Each contract lists REQUIRED capabilities by any power system, e.g.
  "Clear the flooded mine: Earth Adept OR Martial Level 4 with a pick-style,
  + any light source (Light spell, glow potion, or light-emitting beast)".
- Player assigns which of THEIR schools, styles, potions, weapons, beasts,
  allies, and items fill each requirement. Any school/style you have at the
  required rank qualifies, not just the most recent one.
- Success chance shown as a range (exact if you have Divination/allies).
  Partial success and complications are possible.
- Contract types: escort, hunt, investigate, enchant, heal plague, ward a
  city, smuggle, assassinate (villain), diplomacy, research, dungeon delve,
  beast capture, tutoring, court service, forge commission, potion supply,
  bodyguard, arena fixing (crime).
- Pay scales with region wealth, your reputation there, and risk.
- Abandoning a contract: Honor loss, guild penalty.

---------------------------------------------------------------------------

## 18. DUNGEONS

- Tiers I–VI. Each dungeon: theme (crypt, flooded mine, elven ruin, dragon
  lair, void tear, sunken temple...), floor count (I: 3 floors → VI: 12+),
  modifiers (darkness, poison air, anti-magic, beast nest), and a boss.
- Some dungeons are always on the map; others appear only via rumors,
  artifact clues, or Calamity stages; some collapse or change after events.
- Floors are built from ROOMS drawn from a deck: combat, elite, trap,
  puzzle (needs a specific school, style, potion, beast ability, or tool),
  treasure, shrine (blessing or curse), merchant, rest, secret, event, boss.
- SUPPLIES: torches, food, potions; running out causes Sanity and Health
  loss each room.
- PUSH-YOUR-LUCK: loot is "carried" until you extract. You can leave
  between floors; dying or fleeing in a panic loses some carried loot.
  Deeper floors = better loot and higher risk.
- LOOT TABLES by tier: gold, materials (§8), ingredients (§7), tomes and
  manuals, eggs, artifacts, Masterwork gear (I–III), Unique gear (III+),
  Ancient weapons (IV+, mostly from bosses and secret rooms).
- Party: you + up to 3 companions (Close Friend+ NPCs or apprentices) +
  your beasts. Companions can die.
- First clears give feats; repeated clears give reduced loot (anti-grind).

---------------------------------------------------------------------------

## 19. COLOSSEUM & GAMBLING

Each major city has an arena; the capital hosts the Grand Colosseum.

### 19.1 Betting
- Each season a fight card is posted: duels, team fights, beast pits,
  champion bouts, special events.
- Bet types: winner, method (knockout, yield, death), upset specials.
- Odds include a house margin, so blind betting loses money on average.
- INFORMATION EDGE: scouting fighters (time cost), Divination, a friend in
  the fighter's camp, beast-sense on pit beasts, or rumors improve your
  knowledge and can reveal true odds.
- FIXING: bribe or poison a fighter (crime; Infamy; Honor loss if found
  out; arena ban; possible execution for repeat offenders).
- Betting limits scale with Social Class. Gambling debt can come from loan
  sharks (Thieves' Shadowhand) and feeds the debt-default loss condition.
- Winning streaks attract attention (house suspicion, robbers).

### 19.2 Fighting
- Brackets: Bronze → Silver → Gold → Champion. Advancing needs wins and a
  minimum Fame.
- Fight types: duel (to yield), team fight (with companions), beast pit
  (your beasts fight; Beast Tamer specialty), death match (big rewards,
  real death risk), exhibition (low risk, crowd-pleasing).
- CROWD FAVOR: showy choices (risky techniques, flashy spells) raise Fame
  even in a loss; efficient choices win more safely.
- Rewards: Gold, FAME (all fights), HONOR (fair fights, sparing a yielded
  foe), PRESTIGE (Gold bracket and up, royal tournament), sponsors, and
  arena-only items.
- THROWING a fight for money: Gold now, Honor loss, ban and Fame loss if
  discovered.
- Royal tournament once a year: winning is a Great feat and can grant a
  Knight title.
- Win path: Grand Champion retiring undefeated (§3).

---------------------------------------------------------------------------

## 20. EXPLORATION & EVENT SYSTEM

Every location has an event DECK, not a fixed list. When you explore:
1. Build the eligible pool from conditions (class, race, morality, Honor,
   Infamy, social class, schools, styles, beasts, weapons, season, time of
   day, reputation, titles, guild, relationships, Calamity stage, past
   events/flags).
2. Weight by rarity; recently seen events are suppressed.
3. Each event has 2–5 choices; some only appear with a matching class,
   school, style, potion, beast, weapon, item, ally, or title. Choices can
   start multi-part CHAINS that continue in later seasons or other cities.
Event outcome types: combat, loot, NPC met, relationship change, rumor
(unlocks a location/dungeon/quest), crime witnessed, trap, curse, blessing,
merchant, recruitment, beast encounter, egg, ingredient find, material
find, artifact or ancient weapon clue, guild invitation, arena invitation,
political intrigue, Calamity sign.
Every class must have class-specific events in every city (a smith is asked
to repair a guard's blade; an alchemist is suspected of a poisoning; a
swordsman is challenged in the street; a tamer finds an injured beast).

---------------------------------------------------------------------------

## 21. CONTENT VOLUME TARGETS

Ship in two stages. v1 must be fully playable and pass Phase 4 before any
FULL targets are attempted. Depth and variety per item matter more than
raw counts; thin, repetitive events are worse than fewer good ones.

| Content | v1 target | Full target |
|---|---|---|
| Classes | 5 core | 5 core + 9 unlockable |
| Races | 7 | 18 |
| Backgrounds | 12 | 25+ |
| Magic schools | 30 (spells only up to Master for T4–T5) | 30, all ranks |
| Spells | 2–3 per rank | 3–5 per rank |
| Martial styles | 8 | 15+ |
| Techniques | 3 per style rank | 5 per style rank |
| Alchemy recipes | 40 | 100+ |
| Ingredients | 40 | 80+ |
| Smithing materials | 7 tiers | 7 tiers + exotic |
| Weapon special abilities | 25 | 60+ |
| Ancient weapons | 12 | 30+ |
| Beasts | 30 (5 with evolution branches) | 60+ (10+ branches) |
| Keystone beasts | 4 | 10 |
| Egg types | 12 | 25+ |
| Items | 50 | 80+ |
| Artifacts | 15 | 30+ |
| Dungeons | 8 (covering tiers I–VI) | 20+ |
| Dungeon room templates | 40 | 120+ |
| Arena fighters (named) | 20 | 50+ |
| Events per city | 25 | 40+ |
| Events per wild region/dungeon | 15 | 30+ |
| Named NPCs per city | 10 | 15+ |
| Contracts per city | 12 | 20+ |
| Feats | 40 | 80+ |
| Guilds | 10 | 10 |
| Calamities | 4 | 7+ |
| Multi-part quest chains | 12 | 25+ |
| Deities (for Piety) | 4 | 8 |

---------------------------------------------------------------------------

## 22. DEFINITION OF DONE

- Simulator targets in Phase 4 met.
- A full run takes ~45–90 minutes; early runs usually fail.
- Two runs with different seeds visibly differ in Calamity, events, NPCs,
  beast pool, dungeons available, arena cards, and contracts.
- Two runs with different classes play differently in their first hour
  (different main actions, resources, and win path).
- Every system above is visible on mobile and affects at least two others.
- Every Standing meter in §11 has at least two sources, two uses, and one
  tension, all reachable in normal play.

---------------------------------------------------------------------------

## APPENDIX A — DESIGN RESEARCH NOTES (for reference, not instructions)

Where the ideas above come from, so agents can match the intent:
- Multiple overlapping standing meters: grand-strategy RPGs track separate
  values for prestige, piety, renown and fear/dread, and medieval sandbox
  RPGs track renown, influence, honor and per-faction relations. Lesson:
  each meter has its own sources and its own spend, and some conflict.
- Class set: classic tabletop fantasy classes (fighter, barbarian, ranger,
  rogue, cleric, paladin, bard, druid, warlock, monk, wizard) cover most
  player fantasies. Alchemist, Blacksmith and Beast Tamer are less common as
  full classes, which helps this game stand out.
- Martial cultivation with named realms and breakthroughs comes from
  wuxia/xianxia fiction; it gives swordsmen a progression ladder that feels
  as deep as magic without using mana.
- Ingredient-property alchemy with discovery by experimentation is a
  well-tested design in open-world fantasy RPGs; it turns alchemy into
  exploration rather than a menu.
- Sentient/willful ancient weapons are a staple of tabletop and literary
  fantasy; they add a relationship-like layer to loot.
- Push-your-luck dungeons with carried loot and extraction come from
  roguelike dungeon crawlers and extraction games.
- Barbarian is a class in most tabletop systems; "barbarian" peoples are a
  culture. Hence the Barbarian class + Clanborn race split.

## APPENDIX B — CHANGES FROM v1 OF THIS SPEC

- Fixed all section cross-references in the build plan.
- Fixed the balance conflict (single-strategy cap 30%; mixed bots 20–35%).
- Added classes, power systems, character creation modes, races.
- Added martial arts, alchemy, smithing, weapon grades, ancient weapons.
- Beast party cap is now class/race-dependent with ways to raise it.
- Added dungeons and the colosseum (betting + fighting).
- Expanded Standing into 12 meters; merged Renown into Fame.
- Moved Alchemy out of the magic schools (Warding replaces it in Tier 3).
- Split content targets into v1 and Full.
- Added the instruction to work inside the existing repo.
