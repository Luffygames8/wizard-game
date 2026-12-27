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

**Binding constraint (corrected after architect review).** The "lost waiting on a trial" column is XP lost while a trial is *open*, and the block is **getting into the trial**, not passing it. Over 24 matched lives per cell: every tamer who attempted the rank-4 trial passed, and the third who stall never had a qualifying beast; smiths mostly lack a piece the judges will look at; nobody was ever eligible for the tamer rank-7 trial. So identical tamer results across tiers come from eligibility, which talent does not and should not touch; talent shows in *when* ranks come (rank 6 at 24 against 32). Scholar: experience. Part of the eligibility block may be the simulated player. **Trial requirements are not changed in S17**; the experiments report eligible, attempted and passed separately, and any change to eligibility is an owner decision.

## 2. Season limit (opening-test lives)
For each track and source, cumulative raw XP `U` this season earns `A(U)`, with `c` the existing season cap and `M` the talent multiplier:
`A(U) = U` when `U ≤ c`, else `c + h·(1 − e^(−(U − c)/h))`, `h = 0.3·M·c`.
An action of `x` earns `round(A(U+x)) − round(A(U))` (U quantised to 1e-6), so splitting an amount gives the same total; below the cap this can differ from today's per-action rounding by 1. `h` uses the talent multiplier `M` only, not dedication. Callers that today hard-cap before `gainXp` (study, academy term, martial undeclared sources) pass their cap to `gainXp` so the same curve applies; the research spill-over into another craft is taken before research's own multipliers, so talents never multiply each other. A real accomplishment is recorded whenever the raw amount is positive, even when the curve rounds the XP to nothing.
- Compared (see `scripts/xp-curves.mjs`): today's hard cap (talent stops mattering from about 30 raw XP a season); the proposal's exponential from zero (spreads tiers but slows everybody by about 30-40%, and needs an unevidenced cut to `xpBase`); **chosen: the knee**, which changes nothing below today's cap, so no `xpBase` change and nobody slows down.
- Ceiling of a season: 1.30×c (Ordinary) to 1.72×c (Once in an Age). Intensive practice is therefore somewhat faster for everyone, ordinary included.

## 3. Dedication
`M_eff = M + 0.25·min(1, n/80)`, `n` = **completed** seasons with at least 20 XP of practice measured before talent, modifiers and limits (so talent does not make dedication cheaper, a season spent waiting on a trial still counts, and a token action does not). Never decays, no reset for breaks or changes of trade, no history invented for existing saves.
- Correct arithmetic: a fully dedicated Ordinary practitioner learns at **1.25**, between a Promising (1.15) and Gifted (1.30) beginner, **below** an Exceptional (1.50) one. It narrows the Once-in-an-Age lead from 2.4× to 2.12× against an equally dedicated peer. The proposal's claim that it reached Exceptional pace was wrong.

## 4. Lasting aptitude (the combined advantage)
One mechanism, through `rollPro` / `oddsPro` (core): d20 points `[0, 0.2, 0.5, 0.9, 1.5, 2.3, 3.5]` by tier, times maturity `min(1, rank / (0.6 × top rank of the discipline))`.
- The points move **fail, partial and success only**. A critical result is judged on the unaided total, so superb work does not triple and nothing compounds through quality.
- At even odds on advanced work, +0.2 … +3.5 is a relative advantage of about 2, 5, 9, 15, 23, 35% (the D48 targets, as success on a 50% task). A calibration hypothesis.
- A fraction is applied by a draw forked from the saved random position (nothing extra consumed; same result after reload). Shown odds use the birth tier, and only for a talent the character has discovered.
- Opted in: forging, unique works, legendary reforging, masterpiece; taming, beast trial, handling a case; inquiry leads and treatises; martial, magic and alchemy trials; brewing and experiments. **Not:** combat, damage, ancient awakening, transmutation, examinations, contracts, rival contests, awakening, assessment, admissions, social checks, events. Content cannot opt in.
- No other new talent bonus: rivals, admissions and childhood keep what they do today.

## 5. Breakthroughs
- Proof and trial requirements are unchanged.
- A failed trial gives +1 on later trials at that same threshold, up to +3, cleared on success (research has no trial: a failed treatise teaches the same way). No farming: a failure already costs 40% of the rank's progress and the attempt's materials, and a trial cannot be entered again until ready.
- **Insight (foundation for extraordinary breakthroughs):** real work (not an examination or a treatise) proven at difficulty 5 or 6 gives, once per difficulty, a permanent +0.5 on that discipline's opted-in checks (at most +1). Open to every tier.
- Exceptional accomplishments already count as proof for proof-gated ranks; nothing more is added.

## 6. Late bloomers
8% of lives, from a draw keyed to the life seed (`bloom`), independent of the game's random stream: one discipline gains one tier (never past 6) from an age between 25 and 45. Computed, never stored or shown. Menus, admissions, assessment and dialogue read the birth tier. Undiscovered potential is never announced or shown. It can be **discovered**, as any talent is, by practising it: after 8 dedicated seasons past the age, one log line says they have more in them than they thought. Bloomers are drawn from disciplines below tier 6. Nothing earlier is recalculated.

## 7. Technique variants (architecture only)
`aptitudeOf(s, discipline)` in `core/mastery` is the seam. A future technique may list variants, each with its own routes (aptitude at or above a tier **or** a teacher **or** a discovery): a variant changes application, cost or flexibility, never raw power, and none is closed to a birth tier. No catalogue is built.

## 8. State
`s.sys.mastery = { v: 1, seasons: {track: n}, last: {track: turn}, tries: {track: {rank, n}}, feats: {discipline: [diff]}, after?: n, told?: true }`. Lazily made; reading never creates it. Season accumulators live in `s.caps` (cleared each season as today). A successor starts with none.

## 9. Acceptance criteria
0. An untrained prodigy loses to an experienced master; a dedicated Ordinary outranks a casual prodigy.
1. Ordinary (non-opening) seeded lives: identical XP, checks and random stream (golden test).
2. An existing save loads, saves and reloads; no rank, XP, technique, qualification or standing changes on load.
3. Splitting any amount into pieces earns the same XP; below the cap, XP is today's within rounding.
4. Repetition within a season approaches, never passes, `c + 0.3·M·c`.
5. Dedication: a token action does not count; the multiplier follows the formula; no decay.
6. Aptitude: zero at rank 0; the table above at rank 4+; absent from combat checks; same result after reload.
7. A failed trial raises the next by 1 up to 3; success clears it.
8. Late bloomer: about 8% over 10,000 seeds, same life same answer, ages 25-45, no leak before the age.
9. Controlled experiments across all seven tiers, ages 20, 30, 40, 48, at equal rank and at equal age: trials eligible, attempted and passed separately; time to rank, XP gained and lost, trials and outcomes, work quality, standing, gold, materials; 200 matched seeds per main comparison where practical, each labelled controlled or player-achievable.
10. Independent audit, with significant fixes rechecked.

A successor of an opening life keeps the rules and starts with no mastery state and their own bloom draw. Academy pace is re-checked against S13.1, and character level and combat strength (which rise with faster XP) are measured.

## 10. Not in S17
Ability catalogue, combat, spellcrafting, innovation system, inheritance, any change to NPC talent, childhood practice or `xpBase`.
