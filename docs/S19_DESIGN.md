# S19 design: command combat and the ability catalogue (read-only study; NOT authorised for implementation)

D49. From an architecture study of the code on `claude/spatial-prototype`. **[measured]** = observed on current code; **[modelled]** = a simplified model, not the game; everything else is proposal.

## 1. Recommendation
One round-based command engine with visible enemy intent. It is fed by the existing combat providers and connected to the game through a recorded **command tape**. Manual and automatic play use the same engine; only the source of commands differs. Existing lives keep today's resolver. Existing spells, techniques, potions, weapon and beast abilities are compiled into one ability shape, with hand-written depth layered on top.

## 2. What exists
| piece | finding |
|---|---|
| `src/core/combat.ts` | provider seam (stats, options, allies, onUse, after) used by magic, martial, alchemy, smithing, beasts, social, arena, dungeons, lore, paths. Keep |
| `src/systems/combat/engine.ts` | seeded auto-battle, one enemy, 20 rounds, fixed priorities |
| `src/systems/combat/resolve.ts` | injuries, death ward, sworn allies, aftermath. Aftermath reusable |
| interface | no fight screen; only the simulator prepares a plan |
| content [measured] | 424 spells, 135 techniques, 63 enemies (14 named), 49 beasts, 44 potions, 31 weapon abilities, 43 injuries; 171 combat effects in 131 events |

**Faults found (not fixed here):**
- Beast combat abilities do nothing: the engine reads only `guard`, `heal` and `stun`, and no beast ability has those ids [measured, confirmed by search].
- Difficulty is a cliff: a sample early swordsman wins about all level 4 fights and none at level 6 [measured].
- `dot` and `drain` behave as plain attacks; each spell or technique works once a fight.
- Spell damage is built from Might and Agility, not Intellect.
- Martial rank counts three times (attack, technique power, a further bonus).
- An arena team bout names two fighters and fights one.

## 3. Architectures compared
The difficulty: a fight is a synchronous effect, often nested inside an action, dungeon room, tournament or season change.

| | A. suspend and continue | **B. command tape (recommended)** | C. richer automatic plan |
|---|---|---|---|
| method | save the unfinished effects and resume | run on a copy until a command is needed; replay the whole action with the recorded commands | more standing orders |
| call sites | all restructured | unchanged | unchanged |
| save | new continuation, probably a version bump | small additive record | none |
| risk | lost or doubled effects | replay must be deterministic | is not command combat |

B in outline: the interface sends the triggering action; it runs on a clone; a combat effect with no command left throws a pause; the player chooses; the command is saved before its result is shown; when the fight ends the action runs once on the real state with the whole tape. A reload replays to the same round. Copying a 50-120 KB life took 0.4-1.3 ms here [measured]; a phone is slower.

Timeline and action-point turns were rejected: more taps, or a permanent order bar.

## 4. Rules
- **Round:** enemy intent shows; one command (Attack, Ability, Guard, Item, Flee) and optionally one free companion signal; resolve by band (swift, normal, slow) then speed; statuses tick. Intent is fixed before the command.
- **Accuracy:** `hit = clamp(92% + 1% × speed difference, 70%, 98%)`. A miss is a glancing blow (40% damage, no side effect).
- **Damage:** `S = attack + 0.6 × ability power`; `damage = S² / (S + defence) × element × opening × stagger × guard × (0.9..1.1)`; combined bonus capped at ×2.5. Physical attack as today; magical attack `2 + 0.6 Int + 0.2 Will + school rank + focus`. Crit as today.
- **Reactions** are prepared, never prompted. Guard cuts 60%, then 35%, then 15% if repeated. Guarding a heavy blow gives an **Opening** (next attack ×1.4).
- **Poise:** `3 + floor(level/4)`; at zero the enemy loses a turn and any charge.
- **Resources:** existing pools only. Guard restores a little, never more than half of what this fight spent.
- **Statuses:** burning, bleeding, poisoned, chilled, blinded, weakened, exposed, bound, silenced, braced, warded, quickened; refresh, never stack; at most three harmful; repeated control weakens.
- **Elements and field:** existing elements (weak ×1.5, resist ×0.6); soaked and oiled interactions; at most two field tags.
- **Weapons:** sword parries; greatsword and hammer break poise; axe bleeds; spear interrupts charges; dagger exploits; bow shoots first; mace and staff weaken; unarmed controls; wand quick, tome strong.
- **Loadout:** one style passive and six abilities, changed outside fights.
- **Beasts:** a standing order (press, protect, harry) and a signalled species ability with a recharge.
- **Enemies:** data-driven moves with five temperaments; intent shown by category, exact details by study. The enemy reads no hidden player information.
- **Bosses:** two or three phases, a signature charge, a weakness to find, a non-damage answer, no killing timer.
- **Defeat:** flee as today plus 15% per failed try, chance shown; a non-deadly defeat leaves 10% health and may injure; only fights marked deadly beforehand kill.
- **Automatic resolution:** same engine and rewards, a simpler policy; offered from the start or mid-fight.

## 5. Talent, proficiency, variants
- Talent has **no direct combat term**. It acts through learning, trials and access to variants. A test must show identical fights at equal rank across all seven tiers.
- One proficiency channel: +10% ability power per rank above the requirement, at most +40%.
- Use unlocks sidegrades, never raw power, counted once per fight against worthy foes. XP likewise once per ability per fight.
- Variants open by aptitude **or** teacher **or** discovery (`aptitudeOf`), never by birth alone, without revealing hidden talent.
- Noncombat use keeps the existing tags and capability gates.

## 6. Ability data (sketch)
```ts
Ability = z.object({
  id, name, desc, from: z.string().optional(),            // overlay on an existing spell or technique
  source: z.enum(['magic','martial','beast','item','weapon','general']),
  discipline: z.string().optional(), rank: z.number().int().default(0),
  band: z.enum(['swift','normal','slow']), target: z.enum(['self','ally','enemy','all_enemies','field']),
  cost: Effects, recharge: z.number().int().min(0).max(5), charge: z.number().int().min(0).max(2),
  requires: z.object({ weapon, field }).partial().optional(),
  parts: z.array(Part).min(1),   // damage, heal, shield, status, cleanse, react, poise, order, summon, field, reveal, flee
  combo: z.object({ when, then }).optional(),
  variants: z.array(z.object({ id, change, routes: z.array(z.enum(['aptitude','teacher','discovery'])).min(2) })),
  world: z.object({ tag, desc }).optional(), tags, ai
}).strict()
```
A pure compiler turns every existing ability into this shape, so all content works from the first day.

## 7. Representative catalogue
| ability | effect | exercises; world use |
|---|---|---|
| Cinder Script | fire mark that bursts if struck next round | delayed combo; burn a seal |
| Rimehook | ice, chills | band change; freeze a crossing |
| Borrowed Thunder | charged lightning, stronger on soaked | charge and element |
| Tidewall | shield that soaks an attacker | reaction; hold back water |
| Lantern Oath | reveals intent, blinds the wicked | reveal; light |
| Hollow Name | silences | counter to casters; unsettle a liar |
| Marrow Debt | pays health, drains, halves next healing | trade-off |
| Thread the Eye | swift dagger, stronger on exposed | combo |
| Millstone | slow poise breaker | force a door |
| Answering Cut | parry and reply | reaction |
| Broken Cadence | delays the target | order control |
| Long Reach | spear, breaks charges | interrupt; reach a gap |
| Set the Heel | braced, cannot flee | hold a gate |
| Second Breath | once: recover some vigor | resource limit |
| Quarry Mark | exposes; companion targets it | synergy; tracking |
| Shoulder In | beast intercepts | protection; move an obstacle |
| Heel and Harry | beast breaks poise, bleeds | joint attack |
| Cold Nose | beast reveals weakness and ambush | scouting |
| Pitch Flask | oils | fire combo; feed a beacon |
| Bitterleaf Wrap | heals, cleanses, adds toxicity | treat a patient |
| Glass of Noon | blinds all | group target; signal |
| Read the Stance | reveals, grants an Opening | any build; judge a duellist |
| Offer Terms | a thinking foe may yield | bloodless ending; negotiate |
| Kick the Lantern | removes light or lights brush | environment |

Variants are sidegrades: Millstone may become a wider, weaker sweep or a charged, heavier breaker.

## 8. Balance check [modelled]
6,000 fights per cell against one reference enemy; statuses and field not modelled. Win rate, attack-only / automatic / skilled: fresh wizard at level 3: 0 / 32 / 62%; early swordsman at 6: 7 / 82 / 93%; guild swordsman against a level 9 boss: 8 / 80 / 94%.

- Without recharge, guard openings and the 0.6 scaling, repeating the best attack beat tactics. Those three are necessary.
- **Heroes come out stronger than today** (abilities can be reused). Before release the even-odds level must be retuned to within one level of today's, checked over whole lives.

Worked encounters (expected values): a fire bolt against a wolf weak to fire breaks its poise on the second cast (win in 4 rounds, 62% health left; 6 rounds and 44% without the weakness). A knight: guard the heavy (17 becomes 7), then punish with a technique. A level 8 boss that charges every third round: guarding takes 23 instead of 57, staggering it first takes none.

## 9. Phone interface
Enemy and one-line intent at the top, log in the middle, a 2×2 grid at the bottom (Attack, Abilities, Guard, More), 44 px targets; tap to see a forecast, tap again to act; two or three taps a round; one to three minutes a fight. Landscape puts commands on the right.

## 10. Saves
Optional `rules`, `fight`, `loadout`, `known` under `s.sys.combat`; missing `rules` means today's resolver. Version 13 can stay.

## 11. Plan and size
0. Golden tests of today's resolver and proof that a taped replay is exact (go or no-go) — small.
1. Ability schema and compiler — medium.
2. Engine, policy, balance matrix — large.
3. Tape, resume — medium.
4. Fight screen and loadout — large.
5. 24 abilities, 8 enemy scripts, 1 boss, beast signals — medium.
6. Whole-life balance, audit, phone review — medium.

0-3 are foundational; 4-6 are the vertical slice; the rest of the catalogue comes later.

**Risks:** economy and mortality drift; hidden nondeterminism in long actions; fatigue if every minor fight is manual; catalogue sprawl; the model omits statuses, groups and most builds.

## 12. Questions for the owner
Settle before building: (1) do existing lives keep the old combat for good (recommended)? (2) adopt priority bands, decaying protection and charge-and-interrupt from the pending Phase XIII proposals? (3) may anyone under sixteen fight (recommended: sparring and non-deadly scares only)?
Can wait: automatic by default for weak enemies (recommended); warnings before a companion can die; yielding as the default against thinking foes; loadout changeable anywhere outside fights (recommended); length of an ordinary fight.
