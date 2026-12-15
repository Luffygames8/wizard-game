# Magic system (§5): Agent B

Files: `index.ts` (install, ops, conditions, providers, actions), `lib.ts` (school/track/spell helpers, constants),
`trial.ts` (breakthrough trials), `rewind.ts` (Time "rewind"), `magic.test.ts` (19 tests).
Content: `src/data/magic/schools.content.ts` (30 schools + affinity web, 17 backlash injuries, 2 spells per Tier 1 school).

Conventions: power system id `magic`, resource `mana`, ranks 0..7 (Untrained → Archmage). Each school is a progress
track `school:<schoolId>` opened with `openTrack(s, key, 'magic', { mult })`. Tier multipliers: T1 ×1, T2 ×1.6, T3 ×2.5, T4 ×4, T5 ×7.
`track.maxRank` is kept in sync with the max-rank rules below (at every XP gain and every season).

## 1. Public API

### Effect ops
| op | args | behavior |
|---|---|---|
| `learnSchool` | `school, rank?` (default 1) | Grants a school. This is a grant, so it skips the adjacency rule, but EXCLUSIVE schools (Dragon) still need `grantedBy`. Raises the rank to `rank` (never lowers it), clamped to the current cap. |
| `schoolXp` | `school, amount, source?` (default `'study'`) | XP through `gainXp` (season caps per source and school, `ctx.scale`, modifiers, breakthrough gate). `school: '*'` = the best school that can still gain (highest rank, then higher tier). No-op for an unknown school. |
| `learnSpell` | `spell` | Adds the spell to `granted`. A granted spell is usable one rank before its unlock rank. Spells always unlock on their own at `spell.rank`. |

### Conditions
- `school: { id, rank? }`: rank defaults to 1, so an Untrained (rank 0) track does not count. `id: '*'` = any school.
- `anySchool: { tier?, rank? }`: **tier is a minimum** (`{ tier: 4, rank: 7 }` = Archmage of any Tier 4+ school, the Wizard win path).
- `spell: '<spellId>'` or `spell: 'tag:<utilityTag>'` (any usable spell with that tag), e.g. `show: { spell: 'tag:blink' }`.

### Actions (all category `magic`; `available()` returns `'hidden'` when the hero has nothing relevant)
| id | params | slots | cost / notes | fatigueKey |
|---|---|---|---|---|
| `magic_study` | `{ school }` | 1 | 5 stamina; source `study` (xp from the powerSystem source) | `magic_study:<school>` |
| `magic_practice` | `{ school }` | 1 | mana 5+3×tier; source `practice`. Backfire chance 2%+3%×tier+4%×repeats (+10% below 25% mana) −1%×rank. A backfire applies `backlash[0]` and gives 30% XP. | `magic_practice:<school>` |
| `magic_meditate` | `{ school }` | 4 | season-long: study ×2 + practice ×1.5 (both capped), no mana cost, +10 mana, +5 sanity | `magic_meditate:<school>` |
| `magic_begin` | `{ school }` | 2 | 10×tier gold; opens the track at rank 0 (Untrained); follows the school-start rule | `magic_begin` |
| `magic_mentor` | `{ school, npc? }` | 1 | source `mentor`. Uses an NPC with `skills['school:<id>'] > your rank` and relation ≥ 20 (8×tier×(rank+1) gold, −2 relation), else a location service `magic_tutor`, `magic_tutor:<school>`, `academy` or `academy:*` (double price) | `magic_mentor:<school>` |
| `magic_read_tome` | `{ item }` | 2 | item with tag `tome:<school>`; one time per item id; source `tome`, XP by rarity 60/100/160/250/400; `spell:<id>` tags grant spells | `magic_tome` |
| `magic_breakthrough` | `{ school, via? }` | 1 | runs the next trial step (see below) | `magic_breakthrough:<school>` |
| `magic_cast` | `{ spell }` | 0 | out of combat. Heal spells restore `spellPower` health. A utility tag sets flag `spell:<tag>` until the season ends; `veil` and `light` also set the bare flag (`veil` is read by core `canCrossRealm`). `rewind` restores the state from before the last action or choice, once per year. | `magic_cast:<spell>` |

### Breakthrough trial (`trial.ts`)
This is a multi-step process. Once a track is `ready` (core `gainXp` stops at a `breakthroughAt` rank), `magic_breakthrough` runs these steps:
1. **guide**: `via: 'teacher'` costs 25×tier×nextRank gold (+2 prep). It is free with +3 prep if flag `magic:mentor:<school>` is set, or with an NPC who has the skill ≥ next rank and relation ≥ 40. `via: 'text'` needs an item tagged `tome:<school>` or `forbidden_text` (+1 prep, −3×tier sanity, +2×tier corruption for shadow/blood/necromancy/curse/void).
2. **reagents**: `via: 'item'` consumes one item tagged `reagent:<school>` or `reagent` (+1 prep). `via: 'gold'` costs 15×tier×nextRank gold.
3. **trial**: d20 + best of (`school` bonus, willpower/2) + `check:breakthrough` modifiers + prep, against DC 10 + nextRank + tier. One attempt per season.
   - Crit or success: core `breakthrough(true)`, the new rank's spells unlock, and Prestige rises by newRank × tier (crit also gives +5 sanity).
   - Partial: `backlash[0]`. The hero stays at the trial step and may retry next season.
   - Fail: core `breakthrough(false)` (lose 40% of progress) plus a full weighted backlash roll. The outcomes are injury, mana burn (`resMax mana`), sanity loss and corruption; Tier 4–5 lists include `lose{cause:'death'}`.
- Helpers for the UI: `breakthroughPlan(s, school)` returns the step, costs, prep and odds. `trialOdds(s, school)` returns odds as words, or exact with Divination.

### Providers and hooks
- **Check provider** `school`: `{ school, minRank? }`, where `'*'` = best school. The bonus is `rankBonus(rank)`: 3/4/6/7/9/10/12 for Novice through Archmage. Returns null below minRank (minimum 1) or for an unknown school.
- **Odds revealer**: Divination rank ≥ 3 (Adept) shows `'exact'` odds for every check.
- **Capabilities** (each one lists every school that qualifies, so the old "only your latest school" bug cannot happen):
  `school {school, rank}` (`'*'` = every school at ≥ rank) · `schoolTier {schoolTier, rank}` (tier ≥ schoolTier) ·
  `spellTag {spellTag}` (every usable spell with that utility tag). Option ids are `school:<id>` and `spell:<id>`. The bonus is `rankBonus`.
- **Combat provider** `magic`:
  - stats: `atk` = best rank, `def` = Warding rank.
  - options: each usable spell the hero can afford, with id `spell:<id>` and cost `[{op:'res',id:'mana',amount:-cost}]`. Power gets +15% per rank above the spell's own rank. Kinds map as damage/drain/dot → attack, shield → defend, and so on; a `blink` tag maps to `flee`.
  - `onUse`: combat XP (source `combat`).
  - `after`: on a win, +50% combat XP for each school used.
- **Mod provider** `magic:affinity`: race or lineage `affinities[school]` → `xp:magic:school:<id>` ×(1 + 0.1×affinity).
- **Season hook** `magic:season` (order 520): clears the season-only spell flags, resets per-fight state and re-syncs track caps.
- **Post-action** `magic:rewind`: takes an in-memory snapshot, only while the hero has a usable `rewind` spell. Snapshots are not saved, so a reload clears the undo.
- **Meters**: writes `prestige` on breakthroughs. Resources touched: `mana`, `stamina`, `sanity`, `health`, `corruption`.

### Rules
- **Starting a school** (`canStartSchool`):
  - a known adjacent school at Adept (3)+, OR
  - a grant: the school's `grantedBy` condition, race/lineage affinity ≥ 1, flag `magic:access:<school>`, or a modifier `magic:access:<school>` with add > 0 (talents/backgrounds).
  - EXCLUSIVE schools (`dragon`) open only through `grantedBy` (`race: dragonkin` or flag `dragon_bonded`).
- **Max reachable rank**:
  - base by tier: T1–T4 = 7, T5 = 6
  - \+ modifier `magic:maxRank:t<N>` (talents)
  - \+ modifier `magic:maxRank:<school>`
  - +1 if affinity ≥ 2, −1 if affinity ≤ −2
  - \+ numeric flag `magic:cap:<school>` (events, artifacts)
  - clamped to 1..7. The core cross-training cap still applies on top.
- **Backlash convention**: `school.backlash[0]` is the mild outcome; the full list is weighted.

### `s.sys.magic`
`{ trials: Record<school,{step:'guide'|'reagents'|'trial', prep:number}>, granted: string[], readTomes: string[], seasonFlags: string[], rewindYear?: number, fightUsed: string[] }`
Ranks and XP live in `s.sys.progress['school:<id>']` (core).

## 2. Content Phase 3 should write
- **Spells**: 2–3 per rank per school (T4–5 only up to Master). Each needs `utility.tag` where it makes sense.
  - Documented tags: `light`, `veil` (Illusion: undead surface travel), `blink` (Space: prison escape), `rewind` (Time: undo, rank 5+), `gravity_open` (Gravity: sealed ruins), `dig`, `featherfall`, `purify`, `scry`, `ward`, `charm`, `speak_dead`, `water_breathing`, `fly`, `summon_mount`.
  - Events gate on `show: { spell: 'tag:<tag>' }`; contracts gate on `{ spellTag }`.
  - Shipped already: `ember_bolt`, `kindle`, `water_lash`, `purify`, `stone_skin`, `shape_stone`, `gust`, `featherfall`.
- **Items**:
  - tomes: `kind:'tome'`, tags `tome:<school>` plus an optional `spell:<id>`, with rarity setting the XP
  - forbidden texts: tag `forbidden_text`
  - reagents: tag `reagent` or `reagent:<school>`
- **Races and talents**:
  - `affinities: { <schoolId>: n }` (for example dragonkin `{ dragon: 2, fire: 1 }`)
  - talent mods `magic:maxRank:t4`/`t5` +1, `magic:access:<school>` add 1
  - backgrounds can set flag `magic:access:<school>` in startEffects
- **NPC mentors**: `skills: { 'school:<id>': rank }`. Locations offer service `magic_tutor` or `magic_tutor:<school>`.
- **Breakthrough flavor events** can set `magic:mentor:<school>` (a free teacher) or `magic:cap:<school>` (+cap).
- **Injuries** used by backlash already ship in my content file (`scorched_hands`, `crushed_ribs`, `rune_brand`, …).

## 3. Schema change requests
1. `School`: add `exclusive: z.boolean().default(false)`. Reason: Dragon must be opened ONLY by `grantedBy`, never by adjacency. My workaround is the hard-coded `EXCLUSIVE = new Set(['dragon'])` in `lib.ts`.
   ```diff
   - adjacent: z.array(z.string()), grantedBy: CondZ.optional(),
   + adjacent: z.array(z.string()), grantedBy: CondZ.optional(), exclusive: z.boolean().default(false),
   ```
2. Optional: `Spell.utility.tag` could become `tags: z.array(z.string())` so one spell can carry several utility tags. This is not needed now.

## 4. UI (Phase 5)
- **Magic screen**:
  - every school: name, tier, colors, rank name, XP bar (`xp / xpToNext`), cap (`capOf`), affinity badge, "breakthrough ready" badge
  - the affinity web graph (`school.adjacent`), with startable schools highlighted (`canStartSchool` reason as a tooltip)
- **Actions** per school: Study / Practice (mana cost + backfire risk word) / Season of study / Mentor (cost) / Begin school.
- **Breakthrough panel** (`breakthroughPlan`): step 1/2/3, teacher or text choice, reagent choice, costs, odds (word or %), and a backlash warning (red for T4–5: "can kill").
- **Spellbook**: usable spells, mana cost, power, utility description and tag, and a Cast button (`magic_cast`, including Rewind with "once per year").
- **Combat**: spells show as options with mana costs. Contract assignment shows every qualifying school or spell.

## 5. Integration
- **A (creation)**: ships the `magic` powerSystem (my tests use a copy of its numbers). Wizard `startEffects` use `learnSchool`. The cross-training caps come from the class.
- **I (contracts)**: assign a `school:<id>` option, then grant XP with `schoolXp { school, source: 'contract' }`.
- **H (social)**: mentors read `npc.skills['school:<id>']` and `relation()`. Mentor events can use `schoolXp source 'mentor'`.
- **F (beasts)**: please set flag `dragon_bonded` when the hero bonds a dragon (it opens the Dragon school).
- **L (combat)**: consumes my combat provider. Option costs are mana `res` effects; please call `onUse` per use and `after` once.
- **Core**: I read and write flag `veil` (`canCrossRealm`). Rewind relies on `afterChange` running after actions and event choices.
- **G (standing)**: Prestige from breakthroughs. A feat can watch `s.stats.breakthroughs`, `s.stats.magic_best_rank` and `magic_rankups`.
- **Wizard win path**: `anySchool { tier: 4, rank: 7 }`.
