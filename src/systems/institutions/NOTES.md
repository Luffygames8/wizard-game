# Institutions (Agent I) — academies §10, guilds §16, contracts §17

Files: `academy.ts`, `guilds.ts`, `contracts.ts`, `xp.ts` (option id → XP op), `state.ts`, `index.ts`, `testkit.ts` (test world only).
Tests: `academy.test.ts` (10), `guilds.test.ts` (8), `contracts.test.ts` (11).

## 1. Public API

### Effect ops
| op | args | behaviour |
|---|---|---|
| `enroll` | `{ academy }` | Enrolls directly (an exam was passed in an event). Uses a scholarship granted earlier by `academy_apply`, if any. No-op if already enrolled, graduated from or expelled by that academy. |
| `credits` | `{ amount }` | Adds credits to the current enrollment (no-op if not enrolled), then checks graduation. |
| `joinGuild` | `{ guild }` | Joins at rank 1, **replacing** any current main guild (no fee, no joinCond: the content decides). Reputation `guild:<id>` +10; every guild hostile in either direction gets reputation `guild:<hostile>` −15. |
| `guildRep` | `{ amount }` | Adds promotion progress in the main guild (not scaled). |
| `offerContract` | `{ contract }` | Puts a contract on the hero's board wherever they are, for 4 seasons. |

### Conditions
- `enrolled: true | false | '<academyId>'`
- `guild: { id?, rank? }`: rank in guild `id` (default: the main guild) ≥ `rank` (default 1).

### Actions (params)
Academy (category `academy`):
- `academy_apply {academy}`: 1 slot, exam fee 5×tier gold. You must be at `academy.location` (or a location with service `academy:<id>`). Check: `examDc` vs academy-type sources (below). Partial or fail → rejected, can re-apply after 4 seasons. Pass → admitted with a scholarship; enrolls at once if you can pay the first tuition, otherwise use `academy_enroll`.
- `academy_enroll {academy}`: 0 slots. Pays the first tuition and enrolls where you were admitted.
- `academy_course {course, cheat?}`: `Course.slots` time. Applies `Course.gains` with `ctx.scale × focus` (1.25 for older students). If `examDc` is set, there is an exam; `cheat: true` gives −5 DC, but a failed agility/luck check vs 12 means caught cheating. Crit or success → full credits, and the course is passed (credits come only once per course). Partial → half credits, and you can retake it. Fail → 0 credits; 3 fails → probation; a fail while on probation is a strike. Fatigue key `course:<academy>:<course>`.
- `academy_join_club {club}` (1 slot), `academy_leave_club {club}` (0 slots). The limit is 2 clubs, or 1 for older students.
- `academy_capstone`: needs ≥75% of the credits. If `Academy.capstone` is an event id, the action starts that event (1 slot), and the event must set flag `capstone:<academyId>`. Otherwise it is a 4-slot check vs examDc+2.
- `academy_drop_out`: flags `dropout` and `dropout:<id>`; Prestige −5×tier.

Guild (category `guild`):
- `guild_join {guild}`: 1 slot. Needs a location with service `guild:<id>`, no current main guild, `joinCond`, and no expulsion from that guild in the last 12 seasons. Entry fee = 2× rank-1 dues (×1.5 for a dropout, ×0.75 for a graduate). Dropouts also start with −20 progress.
- `guild_leave`: 0 slots.
- `guild_promotion`: 2 slots, at the hall. Guilds have any number of ranks (`topRank(g)`). Needs progress ≥ `promoProgress(rank)` ([0,30,60,100,150,220], then +80 a rank), guild contracts at this rank ≥ rank, deeds (feats + special assignments) for the upper ranks (from 60% of the top), and for evaluating guilds officials' trust ≥ 5×(target−3) from the 4th rank (enforced only if the `feat` op is registered for deeds). See `adventurers.ts` for registration evaluation, rivals, parties, assignments and obligations. If `Guild.ranks[target-1].trial` is an event id, that event runs. It must set flag `guild_trial:<guildId>` on success or `guild_trial_failed:<guildId>` on failure; a post-action hook then promotes or applies the setback. Without an event, the trial is a built-in check vs 10+2×target. A failure costs 25% of progress and blocks another trial for 2 seasons.
- `guild_train {service}`: 1 slot, 25 gold (−5% per rank). Awards 20×scale XP with source `'trainer'`.
- `guild_buy {service, qty?}`: 0 slots. Price = value × (1 − 4% per rank).
- `guild_hall_rest`: 1 slot, restores 40% of health, stamina and sanity. Fatigue key `rest`.
- `guild_lead`: rank 6, 2 slots, costs 10 Influence. Election check (charisma / Influence / Prestige) vs 18. Win → leader: Prestige +20, flag `guild_leader:<id>`.
- `guild_seize`: rank 6, 2 slots. Honor −20 either way. Success → leader and Infamy +20. Failure → Infamy +10, health −10, expulsion.

Contracts (category `work`):
- `contract_board`: 0 slots; returns the list as `msg`. The UI should use `board()` / `contractView()` instead.
- `contract_take {contract, assignments: {reqId: optionId}}`: accept and do the job at once. Takes `Contract.slots` time. Fatigue key `contract:<type>`.
- `contract_accept {contract, assignments}`: 0 slots. Locks the job in; you must work it within 2 seasons or it auto-abandons.
- `contract_work {assignments?}`: performs the accepted contract.
- `contract_abandon`: Honor −5, applies `Contract.abandon`, and a guild contract costs −15 guild progress and −5 reputation `guild:<id>`.

### Contract resolution
- Assignments: every non-optional requirement needs one option id taken from `requirementOptions(s, req.anyOf)`. Optional requirements can be filled for their bonus. One option cannot fill two requirements.
- Check: d20 + Σ assigned option bonuses + ⌊attr/2⌋ for the type's attribute (`TYPE_ATTR`), modded by `check:contract` / `check:*`, vs `Contract.dc`. Tiers come from core `tierFor`.
- Odds are shown as a band. They are exact only if an odds revealer returns `'exact'` for the synthetic CheckDef `{dc, using:[{attr}], label:'contract:<type>'}`.
- Pay = `pay` × (0.6 + 0.2×region wealth) × (1 + regional rep/200) × (1 + 0.15×risk) × dropout 0.85 (unless also a graduate) × guild war 1.3 (guild jobs) × type multiplier × ctx.scale × tier (crit 1.5, success 1, partial 0.5, fail 0).
- Cost: stamina 4×slots + 2×risk.
- Complications: partial → health −2×risk. Fail → health −4×risk and regional rep −3.
- Success or crit: Honor +1 and regional rep +2. A crit also gives Fame +1+risk.
- Illegal contracts: Infamy +2+risk (+3 more on a fail).
- XP: each assigned option gets (8+4×risk) × (crit 1.5 / success 1 / partial 0.5 / fail 0.25) × scale × type multiplier, through the owning op with source `'contract'`, already scaled (the op runs with ctx.scale = 1).
- Guild contracts: +1 contract at this rank and +(10+5×risk)×tier progress.
- Anti-grind:
  - Consecutive repeats of a type use the core repeat curve.
  - Type multiplier: −20% per completed contract of the same type in the last 4 seasons (minimum 25%).
  - Completed contracts leave the board for the rest of the season.
  - Boards re-roll every season.
- Board:
  - Open contracts whose `locations` (location or region ids; empty = anywhere) match are sampled once per season per location, up to 5, deterministically (`fork(s,'board:<loc>:<turn>')`), then filtered by `cond` / guild eligibility.
  - Guild contracts (`Contract.guild`) are always listed for members with rank ≥ `minGuildRank`.
  - Contracts with `minGuildRank` but no `guild` need any main guild at that rank.
  - Offered contracts are listed anywhere.

### Season hooks
- `institutions:tuition` (510): handles misconduct flags, then charges tuition = tuition × age multiplier × (1 − scholarship). If you can't pay, you get a strike.
- `institutions:guild` (520):
  - Dues for your rank (×1.25 during a war; leaders pay none). Each unpaid season costs −10 progress and −5 reputation `guild:<id>`; 3 in a row means expulsion.
  - Influence +max(0, rank−2), +6 as leader.
  - Every 8 seasons a sitting leader faces re-election (check vs 15).
  - Each season there is a 4% chance of a guild war with a `hostileTo` guild, lasting 4–8 seasons (flag `guild_war:<id>` = enemy).
- `institutions:contracts` (530): resets the done-this-season list, expires accepted contracts (auto-abandon) and offers, and prunes the type history and boards.

### Other hooks and providers
- Post-action: academy misconduct and graduation checks, and guild trial flags.
- Deck provider:
  - At your academy while enrolled: `academy:<id>`, `club:<club>` for each club, `academy:<id>:social` (young students only), and `academy:<id>:probation`.
  - Guild member: `guild:<id>`, `guild:<id>:war`, `guild:<id>:election` (turn % 8 ∈ {7, 0}) and `guild:<id>:leader`.
- Mod provider: cumulative `Guild.ranks[0..rank-1].mods` of the main guild.
- Meter hook on `guild_rank`: if content sets your main guild to 0, your membership ends; if content raises it, progress resets.
- Check labels used: `academy_exam`, `course_exam`, `capstone`, `cheat`, `guild_trial`, `guild_election`, `guild_seize`, `contract:<type>`.
- No capability providers. Item-tag options come from smithing (`item:<id>`).

### Academy rules
- **Exam sources by academy type** (best source wins):
  - magic: `school:'*'` / intellect
  - martial: martial / might
  - alchemy: alchemy / intellect
  - smithing: smithing / might
  - beast: tamer / charisma
  - faith: willpower
  - general: intellect / charisma
- **Scholarship** (max 0.9):
  - crit +0.5
  - flag `sponsor` or `sponsor:<academyId>` +0.5 (the flag is consumed)
  - has a talent and beat the DC by ≥5: +0.25
  - Prestige ≥100: +0.25
- **Older students** (age ≥25): tuition ×(1 + 0.04×(age−24)), at most ×2.5. They also get a +25% course gain multiplier, 1 club only, and no `:social` deck.
- **Misconduct** flags (set them from events or other systems; they are consumed):
  - `misconduct:cheating` (also Honor −5) and `misconduct:dueling` are strikes of 1.
  - `misconduct:forbidden_magic` is a strike of 2.
  - 1 strike = probation; 2 = expulsion (Prestige −10×tier, flag `expelled:<id>`).
  - Passing 2 course exams on probation clears it.
- **Graduation** (credits ≥ `creditsToGraduate` and capstone done):
  - Prestige +10×tier and flags `graduated:<id>` and `graduated`.
  - If the `feat` op is registered, it grants the first existing feat of `graduate_<academyId>`, `graduate_<type>`, `academy_graduate`.

### Meters used
Prestige, Honor, Infamy, Fame, Influence, `reputation` (keys `$region` and `guild:<id>`), and `guild_rank` (key = guild id; 0 = not a member). A meter that is missing from content is skipped.

### `s.sys.institutions`
`{ academy?: Enrollment, admitted, rejected, graduated[], expelled[], dropouts[], guild?: GuildMembership, guildExpelled, war?, boards, doneThisSeason[], offers, active?, history }` (see `state.ts`).

### Option id conventions (capability providers must use these so contracts and trainers award XP; see `xp.ts`)
| option id | op called |
|---|---|
| `school:<schoolId>` | `schoolXp {school}` |
| `spell:<spellId>` | `schoolXp {school: spell.school}` |
| `martial` | `martialXp` |
| `style:<styleId>` | `styleXp {style}` |
| `alchemy` / `alchemy:rank` | `alchemyXp` |
| `smith` / `smithing` | `smithXp` |
| `beast:<instanceId>` | `beastBond {beast, amount: ⌊xp/10⌋}` |

Other ids (`item:`, `potion:`, `weapon:`, `tech:`, `ally:`…) give no XP. Ops are called only if registered.

**Power systems should declare XP sources `contract` and `trainer` with season caps.** An undeclared source is uncapped in `progress.ts`. My own anti-grind still applies.

## 2. Content Phase 3 should write
- **Academy**:
  - ≥1 per type per class.
  - `location` must exist; also add service `academy:<id>` to that location.
  - Courses use XP ops with source `study` in `gains`.
  - Clubs are ids with events on deck `club:<id>`.
  - `capstone` is an event id whose success sets flag `capstone:<academyId>`.
  - Events on decks `academy:<id>` (rivals and professors), `academy:<id>:social` and `academy:<id>:probation`. Events that set `misconduct:*` flags.
  - Feats `graduate_<academyId>` (or `academy_graduate`).
- **Guild**:
  - Halls are a location service `guild:<id>`.
  - `services` use these formats; append `@<minRank>` to rank-gate one:
    - `trainer:<optionId>`, e.g. `trainer:school:fire`, `trainer:martial`, `trainer:style:<id>`, `trainer:alchemy`, `trainer:smithing`, `trainer:beast:*`
    - `shop:<itemId>` or `shop:<item|potion|material|ingredient>:<id>`
    - `hall`
  - `ranks[n].trial` is an event id for promotion *into* rank n+1. Its outcomes set `guild_trial:<guildId>` or `guild_trial_failed:<guildId>`.
  - Event decks `guild:<id>`, `:war`, `:election`, `:leader`.
- **Contract**:
  - `locations` hold location or region ids.
  - `guild` + `minGuildRank` for guild-only work.
  - `outcomes` hold the flavour or extra effects; base pay and XP are automatic, so don't add gold to `success`.
  - `abandon` effects.
  - `illegal: true` for crimes (`smuggle`, `assassinate`, `arena_fix`).
- **Sponsors**: events may set flag `sponsor` or `sponsor:<academyId>`.

## 3. Schema change requests
- `Academy.courses[]`: add `minCredits: z.number().optional()` (advanced courses). Not yet used.
- `Guild`: add `kind`/`type` (magic, martial…) so graduates of matching academies get an entry discount. Currently any graduate gets ×0.75.
- Optional: a core `feats` count stat. I read `s.stats.feats` and ask Agent G to `bump(s,'feats')` when granting a feat.

## 4. UI (Phase 5)
- **Academy screen** (`academyView(s,id)`):
  - Tuition per season, exam odds word, admitted, enrolled, graduated, expelled.
  - Courses with credits, slots, passed/taken and exam odds.
  - Clubs, a credits bar toward `creditsToGraduate`, probation badge, capstone button, drop out button (with confirmation).
- **Guild screen** (`guildView(s)`): rank name, progress vs requirement (`promotion`), dues, services (`usable`, min rank), war banner, leader badge, lead and seize buttons at rank 6.
- **Contract board** (`board(s)` + `contractView(s,id,assignments)`):
  - For each requirement, a picker over `options` (label, system badge, bonus).
  - Pay, stamina cost, slots, risk, illegal badge.
  - Odds text, which updates live as assignments change. `bestAssignments` gives the default picks.
  - Accept / Take / Work / Abandon.

## 5. Integration
- Reads:
  - flags `dropout`, `graduated`, `sponsor*`, `misconduct:*`, `capstone:*`, `guild_trial*`
  - `s.stats.feats`
  - `REG.oddsRevealers`
  - capability providers of B/C/D/E/F/H
- Writes:
  - flags `graduated[:id]`, `dropout[:id]`, `expelled:<id>`, `guild_expelled:<id>`, `left_guild:<id>`, `guild_leader:<id>`, `guild_war:<id>`
  - stats `contracts`, `contractsWon`
  - meters listed above
- Calls (guarded): `feat`, `schoolXp`, `martialXp`, `styleXp`, `alchemyXp`, `smithXp`, `beastBond`, plus `potion` / `material` / `ingredient` (guild shop).
