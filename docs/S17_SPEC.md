# S17 specification: talent, mastery and exceptional potential (D48)

Opening-test lives only (`opening:life`). Ordinary lives keep every number. Save version 13: new state is private, additive and lazily made (`s.sys.mastery`).

## 1. What was measured first (code `8cadeb1`, 40 never-schooled lives per cell, instrumented copy, wight in Duskhallow)
| craft, talent | mean rank | XP earned | lost to season caps | lost waiting on a trial | rank ages (median; share reaching it) |
|---|---|---|---|---|---|
| smith, t0 | 3.25 | 2320 | 0 | 1319 (57%) | r3 33 (68%), r5 43 (5%) |
| smith, t6 | 3.67 | 5466 | 800 | 3443 (63%) | r3 37 (78%), r5 41.5 (10%) |
| tamer, t0 | 5.10 | 4636 | 0 | 1849 (40%) | r3 18, r4 22 (70%), r6 32 (70%) |
| tamer, t6 | 5.10 | 11038 | 2144 | 6071 (55%) | r3 17, r4 19 (70%), r6 24 (70%) |
| scholar, t0 | 3.85 | 1255 | 0 | 0 | r3 25, r4 37 (85%), r5 39 (2%) |
| scholar, t6 | 5.38 | 2757 | 156 | 0 | r3 19.5, r4 25, r5 33, r6 44 (42%) |

**Binding constraint.** Smith and tamer: the breakthrough trial. Scholar: experience. The identical tamer results across all tiers are the trial: the same 70% of seeds pass the rank-4 trial at every tier, because talent touches no roll. Talent already brings ranks sooner (rank 6 at 24 instead of 32). So talent must reach the trial odds, not only learning.

## 2. Season limit (opening-test lives)
For each track and source, cumulative raw XP `U` this season earns `A(U)`, with `c` the existing season cap and `M` the talent multiplier:
`A(U) = U` when `U ≤ c`, else `c + h·(1 − e^(−(U − c)/h))`, `h = 0.3·M·c`.
An action of `x` earns `round(A(U+x)) − round(A(U))`, so splitting an amount into smaller actions gives exactly the same total.
- Compared (see `scripts/xp-curves.mjs`): today's hard cap (talent stops mattering from about 30 raw XP a season); the proposal's exponential from zero (spreads tiers but slows everybody by about 30-40%, and needs an unevidenced cut to `xpBase`); **chosen: the knee**, which changes nothing below today's cap, so no `xpBase` change and nobody slows down.
- Ceiling of a season: 1.30×c (Ordinary) to 1.72×c (Once in an Age). Intensive practice is therefore somewhat faster for everyone, ordinary included.

## 3. Dedication
`M_eff = M + 0.25·min(1, n/80)`, `n` = seasons in which the track gained at least 20 XP (about one full piece of practice; a token action does not count). Never decays, no reset for breaks or changes of trade, no history invented for existing saves.
- Correct arithmetic: a fully dedicated Ordinary practitioner learns at **1.25**, between a Promising (1.15) and Gifted (1.30) beginner, **below** an Exceptional (1.50) one. It narrows the Once-in-an-Age lead from 2.4× to 2.12× against an equally dedicated peer. The proposal's claim that it reached Exceptional pace was wrong.

## 4. Lasting aptitude (the combined advantage)
One mechanism, on professional checks that opt in (`CheckDef.aptitude`): d20 points `[0, 0.2, 0.5, 0.9, 1.5, 2.3, 3.5]` by tier, times maturity `min(1, rank/4)`. A fraction is applied by a deterministic draw.
- At even odds on advanced work, +0.2 … +3.5 points is a relative advantage of about 2, 5, 9, 15, 23, 35%: the D48 targets, stated as success on a 50% task.
- Maturity means an untrained prodigy gets nothing and loses to a master (rank adds far more than 3.5).
- Opted in: forging and unique works, masterpiece; taming, the beast trial and handling a case; inquiry leads and treatises; the martial, magic and alchemy trials and alchemy brewing. **Not** combat, damage, awakening, assessment, admissions or social checks.
- Discipline expression is where the edge acts: fewer spoiled materials (smith, alchemy), reading an animal (tamer), connecting evidence (research), passing a trial of technique (martial, magic).
- No second talent bonus anywhere: rivals, admissions and childhood keep what they do today.

## 5. Breakthroughs
- Proof and trial requirements are unchanged.
- A failed trial gives +1 on later trials at that same threshold, up to +3, cleared on success. No farming: a failure already costs 40% of the rank's progress and the attempt's materials, and a trial cannot be entered again until ready.
- **Insight (foundation for extraordinary breakthroughs):** work proven at difficulty 5 or 6 gives, once per difficulty, a permanent +0.5 on that discipline's opted-in checks (at most +1). Open to every tier.
- Exceptional accomplishments already count as proof for proof-gated ranks; nothing more is added.

## 6. Late bloomers
8% of lives, from a draw keyed to the life seed (`bloom`), independent of the game's random stream: one discipline gains one tier (never past 6) from an age between 25 and 45. Computed, never stored or shown. Menus, admissions, assessment and dialogue read the birth tier. After 8 dedicated seasons past the age, one log line says they have more in them than they thought. Nothing earlier is recalculated.

## 7. Technique variants (architecture only)
`aptitudeOf(s, discipline)` in `core/mastery` is the seam. A future technique may list variants, each with its own routes (aptitude at or above a tier **or** a teacher **or** a discovery): a variant changes application, cost or flexibility, never raw power, and none is closed to a birth tier. No catalogue is built.

## 8. State
`s.sys.mastery = { v: 1, seasons: {track: n}, last: {track: turn}, tries: {track: {rank, n}}, feats: {discipline: [diff]}, bloomed?: true }`. Lazily made; reading never creates it. Season accumulators live in `s.caps` (cleared each season as today). A successor starts with none.

## 9. Acceptance criteria
1. Ordinary (non-opening) seeded lives: identical XP, checks and random stream (golden test).
2. An existing save loads, saves and reloads; no rank, XP, technique, qualification or standing changes on load.
3. Splitting any amount into pieces earns exactly the same XP; below the cap, XP equals today's.
4. Repetition within a season approaches, never passes, `c + 0.3·M·c`.
5. Dedication: a token action does not count; the multiplier follows the formula; no decay.
6. Aptitude: zero at rank 0; the table above at rank 4+; absent from combat checks; same result after reload.
7. A failed trial raises the next by 1 up to 3; success clears it.
8. Late bloomer: about 8% over 10,000 seeds, same life same answer, ages 25-45, no leak before the age.
9. Controlled experiments across all seven tiers, ages 20, 30, 40, 48: time to rank, XP gained and lost, trials and outcomes, work quality, standing, gold, materials; 200 matched seeds per main comparison where practical, each labelled controlled or player-achievable.
10. Independent audit, with significant fixes rechecked.

## 10. Not in S17
Ability catalogue, combat, spellcrafting, innovation system, inheritance, any change to NPC talent, childhood practice or `xpBase`.
