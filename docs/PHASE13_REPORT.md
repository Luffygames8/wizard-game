# Phase 13: integration and balance

Done when: every acceptance criterion has a passing test or a documented manual check. See **`docs/ACCEPTANCE.md`**.
- §60 itself isn't in the repository, so the matrix uses the roadmap's restatement of it: the "Done when" conditions of §6.1–6.26 and of Phases 0–12.
- All of them are now covered.

## Gaps found by the acceptance pass, and closed

### Player-owned academy (§6.10), `src/systems/business/academy.ts`
- A private academy now has:
  - a faculty, with teaching and research trading off, and better candidates asking more salary
  - departments: 6 disciplines, 250 gold to open and 12 a season upkeep, each teaching only as well as its best teacher
  - students and an open or selective admissions policy, set once a year
  - prestige, tuition, graduates and graduate quality
- Its season finances become tuition less salaries and upkeep. Once a year a class graduates, and prestige follows graduate quality and research.
- New actions: `academy_hire`, `academy_department`, `academy_admit`. The Business tab shows the academy's figures.
- Because businesses are world state, a successor continues the academy.

### Graduation rank (§6.9, Phase 4), `src/systems/institutions/grad.ts`
- A graduate gets honours, merit or pass. It comes from credits beyond the requirement, less years repeated and misconduct strikes, plus a faculty mentor's word.
- The rank changes guild entry fees (×0.75, ×0.6 or ×0.5), contract pay (×1, ×1.08 or ×1.15) and mentor fees (×1, ×0.9 or ×0.75). It's shown in the education record.

### What you carry changes how you fight (§6.22)
- Holding a wand adds a "Snap cast" of each attack spell: 0.6× power for half the mana.
- Holding a tome adds a "Read from the tome" cast: 1.4× power for 1.5× the mana.

### Fixture saves (Phase 0/1 requirement)
- 12 **real v2 saves** were written by the original v2.0.0-alpha source (sensible bots; each of the 5 classes, early, mid-delve and ended), stored in `core/__tests__/saves/`.
- `fixtures.test.ts` loads every one. It checks that each item from all three old inventories, every gear piece, every rank, the gold, the status and the dungeon mode survive. Each live save then plays 400 more steps on the current rules.

### Smaller fixes
- Creation now hides content no life has discovered (Phase 12 note); discovered-but-unbought content shows as locked.
- The Calamity epilogue text now matches secured victories (Phase 11).
- Hidden achievements go through `achievementView`, so the UI can't leak them.

## Integration fixes from the phone UI pass
- A Playwright pass on an iPhone 13 profile covered 37 screens, using real fixture saves (method in ACCEPTANCE.md).
- **Bug fixed:** the time cost of minute-based actions showed as "0.000925… slots"; it now shows "30 min", "2 h" and so on.
- No horizontal overflow, no undersized buttons and no page errors.
- The Legacy screen's tab labels are capitalised, and the action categories added since Phase 8 have readable names.

## Bundle
- Before: one 2,145 kB chunk (672 kB gzip).
- After: `vendor` 197 kB (58 kB gzip), `index` (engine) 550 kB (184 kB gzip) and `content` (game data) 1,397 kB (431 kB gzip).
- Splitting doesn't change the total, but a code-only update no longer re-downloads the game data, and the three chunks load in parallel.
- The warning limit is set to 1,500 kB, with a comment explaining the content chunk.

## Balance (simulator: 16 lives per bot, meta "all", seeds 1300+7i)

| Bot | Wins | Main paths | Median end age | Hidden dungeon found |
|---|---|---|---|---|
| sensible_wizard | 8/16 | stop calamity 6, dark lord 2 | 54 | 5 |
| sensible_alchemist | 7/16 | founder lineage 3, dark lord 2, stop 2 | 62 | 1 |
| sensible_beast_tamer | **13/16** | stop calamity 8, dark lord 3, lineage 2 | 58 | 4 |
| sensible_swordsman | 9/16 | founder lineage 6, stop 3 | 61 | 0 |
| sensible_blacksmith | 10/16 (was 12/16) | stop calamity 9 | 57 | 6 |
| random, greedy_gold, pure_study, combat_heavy, social | 0/16 each | — | 59–68 | 0–2 |
| gambler | 0/16 | all die of debt by about 20 | 20 | 0 |

- No crashes in 176 simulated lives.
- **Blacksmith:** the smithing check bonus now rises +1.5 a rank past Novice instead of +2, and the forge adds a third of its level instead of half. Win rate went from 12/16 to 10/16.
- **Beast tamer (still high, open):** two levers had no effect, so I reverted both.
  - Fewer beasts in combat (2 instead of 3): 13/16 against 14/16.
  - A smaller class bonus on beast checks: 14/16.
  - The tamer wins young (median end age 43 on the other seed set), mostly by stopping the Calamity. The next suspects are beast utility checks, and the exact odds the tamer sees on beast checks, which let the bot always pick the best choice. Left for the owner's balance call.
- **Economy and exploits:**
  - Gambling stays negative: the gambler goes broke in every life, and the arena betting tests hold.
  - Single-minded gold farming (greedy_gold) ends with about 11,000 gold but no win, so money alone doesn't win the game.
  - The swordsman's business income (2,263 gold at death) is the highest of the class bots, but it doesn't turn into extra wins.
- **Pacing:**
  - Calamity trigger ages come out as specified (200-life test).
  - Graduating at about 20 when entering at 16 is covered by the academy-life test.
  - Lives end at a median age of 54–62.
- **Loot:** reload-proof and once-only behaviour is tested; per-room loot rates are unchanged since Phase 8.

## Tests
- **Replaced:** none.
- **New:** 21 tests.
  - 13 in `fixtures.test.ts`
  - the owned academy and rare-variant loot tests (business)
  - 2 graduation-rank tests
  - wand vs tome (magic)
  - skipping the academy still meets the Calamity in the same age range (foundations)
  - hidden achievements stay hidden (meta)
  - creation hides undiscovered content (lore/meta)
- **Result:** 548 tests pass. `npm run typecheck`, `npm test` and `npm run build` are all clean.

## Migrations
- None. The owned academy's record is optional, created the first time it is managed; graduation rank is a flag.

## Left unverified, or for the owner
- The beast tamer win rate, above.
- Achievement and chain pacing (Phase 12 notes): some achievements are easy, and the chains rarely get past step 1 in 10 lives.
- The bots don't play successor lives or spend Legacy.
- The phone pass is automated (layout and errors), not a hands-on usability review.
