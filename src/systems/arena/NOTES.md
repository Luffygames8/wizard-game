# Arena (Agent K, §19): colosseum, betting, fighting

Files: `state.ts` (state, tuning constants), `odds.ts` (pure pricing math), `card.ts` (seasonal cards, information edge,
views), `betting.ts` (bets, scouting, fixing, loan sharks, settlement, suspicion), `fighting.ts` (fights, brackets,
rewards, throwing, title, royal tournament, Grand Champion), `index.ts` (registrations), `arena.test.ts` (33 tests).

## 1. Public API

### Effect op
| op | args | behaviour |
|---|---|---|
| `arenaInvite` | `{ bracket?: 'bronze'\|'silver'\|'gold'\|'champion' }` (default bronze) | Registers the hero at that bracket if it is higher than the current one. Skips the wins and Fame gates and never lowers the bracket. Sets flag `arena_invited`. |

### Condition
| key | arg | true when |
|---|---|---|
| `arenaBracket` | `{ min?: bracket }` | The hero is registered and at least at `min` (default bronze). |

### Actions (category `arena`)
| id | params | slots | notes |
|---|---|---|---|
| `arena_bet` | `{ bout, kind: 'winner'\|'method'\|'upset', pick: 'a'\|'b'\|'ko'\|'yield'\|'death', stake }` | 0 | Up to 3 bets a season. The stake is capped by Social Class. Blocked where `Region.laws.gambling` is false, unless the region is in the Underworld. Odds are locked when the bet is placed. Bets settle at season end. For `upset`, `pick` is ignored: the bet is "the posted underdog wins by knockout". |
| `arena_scout` | `{ bout, side }` | 1 | Costs 5 gold. Check DC 12 with Int/Agi/Cha. Crit gives exact intel, success gives scouted intel, fail gives rumor intel. `fatigueKey: arena_scout`; when `ctx.scale < 0.5` the result is capped at rumor intel. |
| `arena_listen` | – | 1 | Rumor intel on 2 random sides. `fatigueKey: arena_listen`. |
| `arena_fix` | `{ bout, side (the side that must LOSE), method: 'bribe'\|'poison' }` | 1 | A crime (see Fixing below). |
| `arena_loan` | `{ amount }` | 0 | Loan shark. Adds `ceil(amount × 1.3)` to core `s.debt`. Total borrowing is capped at 3 × the bet limit. Only offered where gambling is legal, in the Underworld, or with flag `underworld_contacts`. |
| `arena_fight` | `{ type: 'duel'\|'team'\|'pit'\|'death'\|'exhibition'\|'champion', style?: 'showy'\|'efficient', throw?: boolean }` | 1 (death: 2) | `fatigueKey: arena_fight`. At most 2 fights a season. Needs health ≥ 30%. The first fight auto-registers the hero at Bronze. |
| `arena_spare` | `{ spare: boolean }` | 0 | The post-win choice after a duel, team, death or champion win. Only available in the same season as the win. |
| `arena_tournament` | `{ style? }` | 4 | Royal tournament. Grand arena only, summer only, once per in-game year, Silver bracket or higher, health ≥ 50%. Three rounds. |
| `arena_retire` | – | 0 | Available while holding the title with ≥ `GRAND_CHAMPION_DEFENSES` (3) unbeaten defenses. Applies `{op:'win', path:'grand_champion'}`. |

### Season hooks
- `arena:settle` (600): resolves every card from earlier seasons, pays bets, rolls fixing discovery and suspicion, and removes fighters killed in death matches from future cards.
- `arena:season` (610): resets per-season counters and the spare offer, lifts expired bans, pays sponsors (Silver+ fighters who fought in the last 4 seasons: 8/20/50 gold, +60 for the titleholder (Phase 4)), and re-checks bracket advancement in case Fame has caught up.

### Other providers
- **Combat provider** `arena`: while a showy fight is running, gives stats `{def:-3, atk:-1}`. This is how "showy lowers win chance" works.
- **Deck provider**: adds deck key `arena` at any arena location. Adds `arena_suspicion` too while the house is suspicious or your winning streak is 3 or more.
- No check providers. No odds revealer of its own: the arena *queries* revealers (see Information edge).

### Meters used
- Fame: wins; showy losses; finishing a yielded foe; lost when caught throwing or fixing.
- Honor: fair wins +1; sparing +3 (+5 in a death match); finishing a foe −8; throwing −6 (−12 if caught); caught fixing −15 or −20.
- Prestige: Gold+ wins (+2, or +4 in the Champion bracket); royal tournament +15.
- Infamy: fixing +3 or +5; caught +10; finishing a foe +4.
- Morality: poison −6; sparing +2; finishing −5.
- Social Class: read for the bet limit.
- Influence: read as a check source in the fixing trial.
- Noble Rank: read for knighthood.

Every meter change goes through a guard, so a meter missing from content is skipped.

### `s.sys.arena` shape (ArenaState in `state.ts`)
```
bracket (-1 = unregistered, 0..3), winsInBracket, wins, losses,
title { held, defenses, lastBoutTurn, won }, fightsThisSeason, lastFightTurn, betsThisSeason,
cards { [locationId]: Card { key, loc, turn, grand, bouts: Bout[], intel { "<bout>:<a|b>": 0..3 } } },
bets: Bet[], fixes: Fix[], fixesTotal, caughtFixing, throwsTotal, throwsCaught,
bannedUntil (turn; 1e9 = life), streak, seasonNet, suspicionUntil,
spareOffer?, current? (only during a fight), tournamentYear, sharkLent, deadFighters: string[]
```

### Flags
- Written: `arena_banned`, `arena_invited`, `arena_fugitive` (escaped execution); `_arena_won` is set briefly during a fight.
- Read: `beast_sense`, `arena_divination`, `arena_rumor:<fighterId>`, `underworld_contacts`.

### Stats written (`s.stats`)
`arenaFights`, `arenaWins`, `arenaWins_<type>`, `arenaLosses`, `arenaTitles`, `arenaSpared`, `arenaKills`, `arenaThrown`,
`arenaBets`, `arenaStaked`, `arenaBetsWon`, `arenaBetWinnings`, `arenaScouted`, `arenaFixes`, `arenaFixesCaught`,
`arenaLoans`, `arenaSuspicion`, `arenaTournaments`, `arenaTournamentWins`, `arenaGrandChampion`.

### Exports for UI and bots
`cardView(s, loc?)`, `getCard`, `nextBracketNeeds(s)`, `arenaState(s)`, `betLimit(s)`.

## 2. How the odds work (balance targets: negative EV blind, at most slightly positive with an edge)
- **True p:** each side's rating is `atk + 0.7·def + 0.5·spd + 0.15·hp`, multiplied by a hidden ±8% form roll. p is a logistic of the rating difference, clamped to 0.04–0.96.
- **House estimate:** p̂ is p shifted by uniform ±0.22 in log-odds.
- **Posted odds:** `1 / (p̂ · (1 + 0.05 + 0.08·(1−p̂)))`, rounded down. The margin is larger on longshots (favourite–longshot bias).
- **Method market:** posted from the type's base distribution with a 15% margin. The true distribution wobbles ±4% around the base.
- **Upset special:** "the underdog wins by KO", priced with a 20% margin.
- **Results:** each card is seeded from `run seed ^ hash(loc, turn)`, so the run RNG is never consumed. Each bout's result is fixed by its own seed. Fixing changes p but not the dice.
- **Simulation results (10,400 bouts):**
  - Blind strategies (coin flip, favourite, longshot) return about −7% to −9%; method bets about −13%; upset specials about −16%.
  - A bettor who knows the true p bets on about 19% of bouts, with mean EV about +2.9% (tested ≤ +5%).
- **Intel levels:** 0 = posted odds plus a band word; 1 = rumor, a ±15% range; 2 = scouted, a ±6% range; 3 = exact. Ranges always contain p but are not centred on it.
- **Sources of exact intel:**
  - Divination: any odds revealer that returns `'exact'` for `{label:'arena:odds', using:[{school:'divination'}]}`, OR condition `school {id:'divination', rank:2}` if that condition is registered, OR flag `arena_divination`.
  - A friend in the fighter's camp: an NPC whose `role` or `faction` is `camp:<fighterId>`, or a relation tagged `camp:<fighterId>`, at Friend tier or higher.
  - Beast-sense on pit beasts: flag `beast_sense`, or a revealer that returns exact for `{label:'arena:pit', using:[{tamer:true}]}`.
  - Seeing either side of a bout exactly also reveals that bout's true method odds.

## 3. Fixing, throwing, suspicion
- **Bribe:** costs 30/80/200/500 gold by bout bracket. Charisma check against DC 10 + fighter.honor/10. A refusal carries a 30% chance of an immediate report.
- **Poison:** consumes an item tagged `poison`. Check DC 14 with Agility or `alchemy`. A failed check carries a 50% chance of being seen.
- **Effect of a successful fix:** the victim's win chance is multiplied by 0.2 (bribe) or 0.35 (poison). The house does not adjust its odds, so a fixed bout is +EV to bet on. That is the temptation.
- **Discovery at settlement:** chance 0.2 (bribe) or 0.15 (poison), +0.1 per earlier conviction, +0.15 if you profited from a bet on that bout.
  - First conviction: Honor and Fame loss, Infamy, and an 8-season ban.
  - Second conviction onward: a life ban, then a trial.
- **Trial:**
  1. Plea: Charisma or Influence×0.1 against DC 14 + 2×convictions. Success means a 200 gold fine; partial means a 500 gold fine (shortfall goes to debt).
  2. If the plea fails: escape check, Agility or Luck against DC 18. Success means you flee: flag `arena_fugitive`, half your gold lost.
  3. If the escape also fails: `{op:'lose', cause:'execution'}`.
- **Throwing a fight:** pays 2× the purse now and costs 6 Honor. Discovery chance is 0.25 + 0.15 per earlier discovery; if found out: Fame −10×(bracket+1), a further −6 Honor, and a ban of 8×N seasons. A titleholder who throws a title bout loses the title.
- **Suspicion:** after a settlement where your streak is ≥ 3 or your net win is > 3× the bet limit, there is a chance (up to 60%) of trouble.
  - It queues an event from deck `arena_suspicion`.
  - If that deck has no events, the fallback is either: the house halves your bet limit for 4 seasons, or robbers take 25% of your gold.

## 4. Fighting
- **Brackets:** Bronze → Silver → Gold → Champion. To advance you need wins in the current bracket (3/4/5) AND Fame of at least 20/80/250 to enter the next. Exhibitions and title bouts do not count toward advancement.
- **Fight types:**

| Type | Requirement | Combat call | Reward multiplier |
|---|---|---|---|
| Duel | – | – | ×1 |
| Team | a combat provider ally with `kind:'companion'` | – | ×0.8 |
| Pit | `s.sys.beasts.party[]` (Agent F's shape: `{name, injured, stats}`); unavailable if `s.sys.beasts` is absent | context `'arena_pit'` | ×1 |
| Death match | Silver+ | `deadly: true` | ×3 |
| Exhibition | – | – | ×0.4; showy Fame ×2; no bracket progress |
| Champion | Grand Colosseum, Champion bracket, one per season | – | ×2 |

- **Crowd favor:** a showy style gives Fame ×1.5 on a win and 50% of the win Fame on a loss, but lowers your stats. An efficient style gets nothing from a loss.
- **Win rewards** (scaled by `ctx.scale`): gold 15/40/100/250 × type; Fame 3/6/12/25 × type; Honor +1 for fair fights; Prestige for Gold+; a 20% chance of an item tagged `arena_prize` for Gold+; plus the rewards of a matching `ArenaEvent` (type and bracket match, `cond` holds).
- **Title and Grand Champion:**
  - Win a champion bout to take the title (the hero faces the highest-rated Champion-bracket fighter); this also grants feat `arena_champion` if one exists. Each later champion-bout win is a defense.
  - Any loss resets the defense count; losing a title bout loses the title.
  - After 3 unbeaten defenses, `arena_retire` wins the run (path `grand_champion`).
- **Royal tournament:** three rounds (gold, gold, champion opponents), non-deadly.
  - Winning pays 500 gold and +15 Prestige.
  - It grants feat `royal_tournament` via the `feat` op if both the op and the feat exist; otherwise it adds +40 Fame directly.
  - If the `nobleRank` op and `nobleRank:knight` exist, Noble Rank is 0 and Honor ≥ 10, it applies `{op:'nobleRank', to:'knight'}`.
- **Combat integration:** fights call `{op:'combat', enemy, context:'arena'|'arena_pit', deadly, onWin:[flag _arena_won]}`. This happens only when the `combat` op is registered AND an `enemy` content entry exists with the same id as the opponent (an ArenaFighter or Beast id). Agent L's op calls `get('enemy', id)`, which would throw otherwise. If either is missing, a stat-based fallback resolver is used: hero attributes, combat-provider stats and companion or beast stats against the opponent.

## 5. Content Phase 3 should write
- Locations with service `arena` in each major city, and `grand_arena` on the capital (the Grand Colosseum). Regions control betting with `laws.gambling`.
- About 20 `arenaFighter` entries across all 4 brackets, with `honor` set (high honor makes bribes harder). Suggested stat scale (hp/atk/def/spd):
  - Bronze: ~40/8/6/6
  - Silver: ~60/12/9/9
  - Gold: ~85/18/13/13
  - Champion: ~120/25/18/17
- **An `enemy` entry with the same id as every arenaFighter and every pit-eligible beast**, so real combat is used (until the schema request below is applied).
- `arenaEvent` entries, especially of type `special` (bouts of that type appear only when an eligible special event exists), plus themed duel, death and champion events with `rewards`.
- Feats `arena_champion` and `royal_tournament` (Great). Feat triggers can use the `s.stats` above, e.g. `arenaWins`.
- `nobleRank` entry `knight`; `winPath` entry `grand_champion`.
- Items tagged `arena_prize` (arena-only gear) and items tagged `poison`.
- Events:
  - deck `arena`: rumors that set `arena_rumor:<fighterId>`, invitations via `arenaInvite`, rival fighters, and `arena_fix` contracts.
  - deck `arena_suspicion`: house enforcers, robbers, a bookmaker's offer.
  - Use condition `arenaBracket` to gate them.
- Camp NPCs: role `camp:<fighterId>`, e.g. a trainer or handler.

## 6. Schema change requests
1. Let the combat op fight arena fighters without duplicate enemy entries. Either:
   - (a) Agent L resolves `enemy` against `arenaFighter`, then `beast`, when no `enemy` entry has that id; or
   - (b) add `enemy: z.string().optional()` to `ArenaFighter`:
   ```ts
   export const ArenaFighter = z.object({ ..., enemy: z.string().optional() }).strict();
   ```
   Reason: avoids writing every fighter twice. Workaround in place: the stat-based fallback resolver.
2. Optional: `npc: z.string().optional()` on `ArenaFighter` (the fighter's camp contact), in addition to the `camp:<id>` role convention. Reason: makes "friend in the fighter's camp" authorable directly.

## 7. UI (Phase 5)
- **Arena screen, Card tab:** list the bouts with type, bracket and name. For each side show the name, the posted decimal odds and the band word. With intel, show the range or exact %, plus source badges (scouted, rumor, divination, friend in the camp, beast-sense). Show the method market and upset odds.
- **Betting controls:**
  - Bet slip: stake slider capped by `betLimit(s)`, "N of 3 wagers this season", and a gambling-law notice.
  - Scout and Listen buttons; a Fix button (crime warning, bribe cost, poison choice).
  - Loan button showing what you would owe.
- **Fight tab:**
  - Bracket ladder with progress from `nextBracketNeeds` (wins and Fame), win/loss record and the title with its defense count.
  - Fight type buttons, each with its block reason.
  - Showy/efficient toggle; a "throw" option behind a warning.
  - Spare/finish prompt after a win.
  - Tournament button (summer, Grand Colosseum); Retire button when available.
- **Status:** ban countdown, sponsor income, and "the house is watching you" while suspicion is active.
