# S19 report: command combat and the first playable ability set

Spec: `docs/S19_SPEC.md` (D50). Base design: `docs/S19_DESIGN.md`. Save version 13 (additive only).

## What a player gets
- New lives fight round by round: **Attack, Abilities, Guard, More**. Up to six prepared abilities and Basic Strike; learned and advanced passives chosen at preparation; "Finish automatically" from the start or mid-fight.
- 24 authored abilities plus Basic Strike, 8 scripted enemies, one three-phase boss (the Barrow King). Beast abilities now work in these fights.
- Under sixteen: non-deadly fights only, and a supervised spar from age 12 in Millbrook that pays and teaches nothing.
- **Existing lives keep the old combat rules.** Nothing is converted. A successor keeps the rules of the life it follows.

## Replay
A fight is a record of the decision that started it and the commands given. Reload, before or after any command, gives the same result (tests in `command/replay.test.ts`; independent audit ran fuzzed fights and ten adult lives with a reload around every command: no divergence). A damaged record is dropped and the life stays as it was before the fight.

## Damage model (B8)
`npx vite-node scripts/s19-balance.ts`. Basic blows to defeat an equal opponent at levels 1 / 5 / 10 / 20: kept S19 model `S²/(S+defence)` = 5.1 / 5.6 / 5.8 / 5.9; `0.40 × power × attack / defence` = 5.1 / 13.5 / 23.9 / 44.8. A level 20 against a level 5: 1.3 against 4.2. The S19 model was kept.

## Balance
**Whole lives** (`scripts/integrated-lives.ts`, 240 matched lives per rule set; the simulator plays adulthood; command fights use the automatic policy):

| | Command rules | Old rules |
|---|---|---|
| Deaths | 16 | 16 |
| Mean end age | 43.4 | 43.3 |
| Mean peak rank | 4.20 | 4.34 |
| Mean gold | 460 | 489 |
| Legacy wins reached | 24 | 33 |

The first such run showed 51 deaths, mostly beast tamers: the old resolver let a companion attack for free. Automatic play now weighs ordering the companion against the hero's own blow, and leaves a losing fight to the death.

**Controlled fights** (60 each, automatic): trained builds win equal-level ordinary fights almost always, in about 2-5 rounds; untrained heroes rarely win; four levels under the boss is close to hopeless.

## What is not met or is weak
- **Fight length (C5):** ordinary fights are 2-5 rounds, which I estimate at well under a minute, not one to three. Lengthening them raised deaths in the whole-life runs, so it is left for your decision.
- **Preparation matters little for strong martial builds:** a single ability wins equal-level knight and troll fights.
- **Magic trails martial against the boss** at equal level (in non-deadly fights about 30% against 100%; the old rules gave 0% and 98%. To the death, automatic play mostly retreats).
- **Ambush detection** is deliberately simple: a keen eye or an animal at your side.
- Not simulated on their own: resistance and immunity, resource depletion, healing loops, and manual against automatic play. Manual play has no policy to simulate; rules and costs are the same code for both.
- Career earnings by calling (40-60 lives each, so rough): swordsmen earn less than under the old rules (816 against 1184 gold); the other callings are about level. I have not isolated why.
- The Phase XIII and XV design packages are not in the repository; values beyond what D50 quotes are authored here and provisional (including the star mapping for passive slots and what counts as a unique gift).
- Old lives keep the old resolver's fault where beast abilities do nothing.

## S18 closeout
A held debt is a notice that must be answered, with the amount, what it does and how to repay; repaying can open a fight, which is then shown. Accelerated childhood: **122 taps** for one scripted child (206 before), every meaningful choice still asked.

## Verification
- `npm test` 1,698 passed; typecheck and build clean.
- Browser (Chromium with touch emulation; **no physical phone**): the fight screen checks (25), S1-S6, S11-S16, S18, morning, orchard, opening, transfer, storage, touch, spatial smoke and the four-year academy career, all passing on the final code except for the one-line animal-death wording fix made during that run; the fight checks and unit tests were repeated after it.
- Independent audits at the replay foundation, the engine and the playable build, with rechecks.
- Not verified: a person playing it by hand, real phones, and fights inside a live academy term or routine week (none occurred in the audited runs).
