# Systems (Phase 2)

Each Phase 2 agent owns exactly one folder here and nothing else.

    src/systems/<name>/index.ts   ← must export `install()`; auto-discovered by core/boot.ts
    src/systems/<name>/*.ts       ← private implementation
    src/systems/<name>/*.test.ts  ← unit tests (vitest)

Rules
- Never edit another agent's folder, `src/core/`, or `src/data/schemas.ts`. If you need a schema change, write it in
  your PR notes; the foundation owner applies it.
- Plug in only through `core/registry.ts`: `registerEffect`, `registerCondition`, `registerAction`, `registerSeasonHook`,
  `registerCheckProvider`, `registerOddsRevealer`, `registerLossCheck`, `registerModProvider`, `registerRunStart`,
  `registerDeckProvider`, `registerMeterHook`, `registerPostAction`, `setNpcResolver`.
- Keep private run state under `s.sys['<name>']` via `sys(s, '<name>', init)`.
- Every effect op / condition you implement is already declared in `schemas.ts` (`EffectOps` / `CondLeaves`) with your
  agent letter. Register a zod `schema` with each so content validation catches bad args.
- Shared numbers that cross systems (Fame, Honor, Prestige, …) are meters: change them with the `meter` effect or
  `addMeter`, never with private fields.

| Folder | Agent | Spec | Implements |
|---|---|---|---|
| `creation/` | A | §2, §4 | power-system framework (ranks, XP + season caps, breakthroughs), `slotsMod`, cross-training caps |
| `magic/` | B | §5 | `learnSchool`, `schoolXp`, `learnSpell`; conds `school`, `anySchool`, `spell`; check source `school`; Divination odds revealer |
| `martial/` | C | §6 | `martialXp`, `learnStyle`, `styleXp`; conds `martialLevel`, `style`; check sources `martial`, `style` |
| `alchemy/` | D | §7 | `alchemyXp`, `learnRecipe`, `ingredient`, `potion`; conds `alchemyRank`, `recipe`; brewing & experimentation actions |
| `smithing/` | E | §8 | `smithXp`, `material`, `weapon`, `awakenWeapon`; conds `smithRank`, `weaponGrade`, `weaponAbility`; commissions |
| `beasts/` | F | §9 | `beast`, `egg`, `tame`, `beastBond`; conds `beast`, `beastCount`; upkeep hook; beast-sense odds revealer |
| `standing/` | G | §11, §12, §15 | `feat`, `title`, `nobleRank`, `decree`; conds `title`, `feat`, `nobleRank`; lifestyle upkeep; feat triggers (post-action) |
| `social/` | H | §13, §14 | `meetNpc`, `apprentice`, `betray`; conds `relTier`, `apprentices`; NPC resolver/generator; relationship decay |
| `institutions/` | I | §10, §16, §17 | `enroll`, `credits`, `joinGuild`, `guildRep`, `offerContract`; conds `enrolled`, `guild`; capability matching |
| `dungeons/` | J | §18 | `enterDungeon`, `loot`; cond `inDungeon`; room decks, carried loot, extraction |
| `arena/` | K | §19 | `arenaInvite`; cond `arenaBracket`; fight cards, betting with house margin, brackets |
| `combat/` | L | §3 | `combat` effect: auto-battle with tactical pre-choices; death & injury rules |
