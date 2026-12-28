# S19 specification: command combat and ability catalogue foundation

Authorised D50 (2026-12-28). Base design: `docs/S19_DESIGN.md`; where the two differ, this file (the owner's D50 decisions) wins.
The Phase XIII and XV design packages the authorisation cites are not in the repository; their rules are used only as quoted in D50, and other values are authored here (provisional).

## Scope and rules of eligibility
- A life is **command-combat enabled** only if it carries the flag `combat:command`, set when a new life is created from this version on. Every existing save lacks it and keeps the old resolver; nothing converts a save. A successor keeps the rules of the life it succeeds.
- Save version 13. All new state is additive: the flag, and the open fight's command record under `s.sys.fight` and the loadout, passives and remembered moves under `s.sys['fight:book']`.
- Stages: (0) replay foundation, audited; (1) ability schema and engine, audited; (2) interface, content, balance, integrated audit. No stage that depends on replay starts until stage 0 passes.
- Not included: bloodlines, birth generation, custom spell creation, another academy, production art, unrelated expansion.

## Acceptance criteria

### A. Replay (stage 0)
1. Same state, seed and commands give a byte-identical resulting state.
2. A reload during a fight, after a committed command, during an enemy charge or interruption, and after settlement resumes at the same point with the same outcome; no roll can be changed by reloading.
3. While a fight is open nothing else can be done with the life; leaving and returning shows the same fight.
4. The same command submitted twice is applied once.
5. Rewards, XP, injuries, costs, fame, contracts and death are applied exactly once, including fights inside events, dungeon rooms, tournaments and season changes, and two fights from one trigger.
6. A fight draws from its own random streams, including what it settles (injury, loot); the life's main stream is left where the decision that led to the fight put it, however the fight is played.
7. A replay from the start of a long fight in a long career stays fast enough to feel immediate (measured; budget 100 ms on the test machine).
8. A replay that cannot be reproduced (content changed, corrupt record) fails safely: the life is kept at its state before the trigger, with a message.

### B. Engine (stage 1)
1. One principal action per side per round; one exposed combatant per side. A companion order or switch is the side's action; a standing companion behaviour adds no extra damaging action. Passive reactions are authored, limited per round, and cannot chain.
2. Priority: +5 full protection; +4 items, switching, escape; +3 to -3 authored per ability. Within a band, effective speed at commitment; exact ties by seeded draw.
3. Guard needs no slot, takes the action, reduces damage 60%, then 35%, then 15% when consecutive. Full protection needs a slot, blocks eligible attacks with probability 1/3^k. Guard and protection share one streak k, which only a non-defensive action resets.
4. Six distinct prepared abilities; Basic Strike always available, free, modest, no side effect. An invalid prepared ability is shown as unavailable with the reason, never replaced.
5. Passive slots: one innate, two learned (opening at the equivalents of two and four stars), one advanced (six stars), mapped to existing ranks. At most one unique gift supplies combat effects in a battle. Racial, equipment and transformation properties and drawbacks remain.
6. Enemy decisions never read the player's uncommitted command or hidden information. The enemy's next move is not shown; charges show a preparation cue; observation, study, equipment, tendencies and named perception abilities reveal what they say and no more.
7. Charges may be interruptible or ordinary; only their authored condition or broken poise stops them.
8. Damage formula chosen by a recorded comparison of the S19 and 0.40 × power × attack / defence models at equal and unequal levels; separate physical and magical attack and defence; genuine misses; speed is not rewarded twice; no universal level scaling; overwhelming strength stays overwhelming.
9. Health, mana and stamina use existing pools once each. Statuses are bounded, refresh without stacking, and cannot lock a side out for good. Resistance, vulnerability, immunity and absorption are distinct.
10. Talent has no direct damage term; at equal proficiency the seven tiers fight identically except through variants they unlocked, and every variant has a route open to ordinary talent.
11. About 24 mechanically distinct abilities (including Spark Draw, Copper Arc, Stone Heel, Still Guard, Coiled Step, Bell Strike, Reed Guard, Basic Strike, Catch the Hilt, Crosswake, High Beacon, Lead Line), 8 enemies, 1 multi-phase boss; martial, magical and beast characters are all viable. Every old spell, technique, item and beast ability id stays valid and usable.
12. Beast abilities have an effect in combat (old resolver fault reproduced first; the fix applies to command combat, and to old lives only if it cannot change their established outcomes — otherwise reported).
13. Two lightning specialists with different plans, and a modestly talented opponent who beats one through preparation, exist as tests.

### C. Interface and integration (stage 2)
1. Attack, Abilities, Guard, More; abilities show the six prepared; More holds items, companion, escape and automatic. HP and resources readable; concise feedback; unavailable actions say why; no confirmation for routine actions; portrait and landscape; 44 px targets.
2. Preparation is offered before ordinary encounters, duels and each tournament bout; an undetected ambush uses the last valid loadout with no free enemy damage; detection restores preparation.
3. Automatic resolution from the start or mid-fight where eligible, with the same rules, costs, rewards and consequences.
4. Under sixteen: supervised sparring, training, academy duels and non-deadly scares only; a child cannot die; training gives no farmable reward, standing or rare drop.
5. Ordinary fights take about one to three minutes (estimated from rounds and taps, not timed by a person).
6. Retreat, non-deadly defeat, injury, death and recovery behave as described to the player before they commit.

### D. Balance and verification
Simulations over equal and unequal proficiency, the seven talent tiers, physical/magical/hybrid/beast builds, fast/slow, defensive/offensive, resistance and immunity, resource depletion, healing and protection loops, interruption, companions, ambush, boss, escape and defeat, manual policy against automatic, old saves and interrupted fights, and the old resolver's baselines; whole lives comparing duration, actions, mortality, resources, progression, earnings and dominant strategies.

### E. S18 closeout
1. A player given a held debt cannot advance without having seen, in a message they must dismiss, the amount, what carrying it does and how to repay; verified through visible controls; independently rechecked.
2. Accelerated childhood needs fewer repeated taps (206 before), with every meaningful choice still asked.

## As built
See `docs/S19_REPORT.md`. Not met: C5 (ordinary fights are shorter than one minute by estimate). Partly: D (resistance, depletion, healing loops and manual-against-automatic have tests or rules but no dedicated simulation).
