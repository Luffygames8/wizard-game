# Phase 4 status (paused)

Work is paused at the user's request after the first tuning round. Everything below is committed on `roguelite-redesign`.

## Done
- Headless simulator and bots (`src/sim/`, usage in `docs/PHASE4_SIM_REPORT.md`).
- Playable mobile UI (`src/ui/game/`), with an action-options API so every action that needs a target offers a pick list.
- Tuning round 1 (three agents):
  - Lineage win now takes most of a life (Swordsman 100% → ~27–47% depending on run); arena payouts cut by about a third;
    nemesis calamity pacts capped; Explore loses value when repeated (no action is positive EV past 4 repeats).
  - Villain ending is a costly, dangerous commitment (8 of 99 wins, was 72 of 88); hero calamity finales are drawn
    more often, have fairer DCs and a non-lethal route for every class; "safe" lost fights no longer kill.
    Primordial beast quests added (Beast Tamer win now possible, rare).
  - Crafting progression fixed (Alchemist/Blacksmith/Tamer no longer stall); Blacksmith starts with a forge;
    Philosopher's Stone/Elixir formularies sold by the Alchemists' Circle; Tamer trials for rank breakthroughs;
    sensible bots fixed and now delve dungeons.
- Polish: resources are clamped to their maximum after every action.

## Latest numbers (60 lives per class, sensible bots, no unlocks; ±12pp)
| Class | Win % | Main wins |
|---|---|---|
| Wizard | 35 | saving the world |
| Beast Tamer | 35 | saving the world |
| Blacksmith | 33 | saving the world |
| Alchemist | 18 | saving the world / villain |
| Swordsman | 47 | lineage, saving the world |
Random and single-minded bots: 0% wins. Arena betting: −8% blind, +2% with exact intel. Careful lives commonly pass 50.

## Next steps when resumed
1. Full 200–1,000-run simulator pass on the combined changes (`npx vite-node src/sim/cli.ts -- --all --runs 200 --jobs 4`).
2. Bring Swordsman down (lineage pace or martial arena/combat XP caps) and Alchemist up (rank 5→7 breakthroughs).
3. Bot policy: score the stop-the-calamity win like other wins; start calamity chains earlier (agent B notes).
4. Dungeons: completions are rare (0–0.5 per life) — check room enemy levels vs tiers.
5. Then Phase 5 (UI/art polish, QA) and merging to `main`.
