# Arcane Life

> Current development, state and setup: [`DEVELOPMENT_HANDOFF.md`](DEVELOPMENT_HANDOFF.md) (branch `claude/spatial-prototype`). The text below describes the original text game.

A mobile-first, text-driven fantasy life-sim RPG. Live a wizard's whole life: a childhood shaped by race, birthplace and family; an academy where you declare your affinities and pick classes; then a lifetime of adventuring, trading, owning property, taking apprentices, founding an academy, and maybe wearing a crown or becoming a Dark Lord. There is no romance, marriage or children: your legacy is your deeds, holdings and apprentices.

Built with Vite + React + TypeScript as an installable, offline-capable PWA. All art is generated in code as SVG.

## Run it locally

Requires [Node.js](https://nodejs.org) 18 or newer.

```bash
npm install
npm run dev        # opens a dev server; it also prints a "Network" URL you can open on your phone (same Wi-Fi)
npm run build      # typecheck + production build into dist/
npm run preview    # serve the production build locally
npm run sim        # headless test: simulates 60 random lives through every system
```

## Deploy for free

**GitHub Pages (already set up):** `.github/workflows/deploy.yml` builds and publishes on every push to `main`.
1. On GitHub, open the repo, then **Settings → Pages**, and set **Source** to **GitHub Actions**.
2. Push to `main` (or run the workflow from the **Actions** tab).
3. The game appears at `https://<your-username>.github.io/<repo-name>/`.

**Netlify / Vercel:** import the repo; build command `npm run build`, output directory `dist`. No other settings needed (asset paths are relative).

**On your phone:** open the URL, then use *Add to Home Screen* (Safari share menu, or Chrome's menu). It then launches full-screen and works offline.

## Saving

- Autosaves to the browser's local storage after every action, with 5 save slots.
- **Menu → Export save file** downloads a `.json` backup; **Import** restores it (also on the title screen).
- Every save stores its seed and RNG state, so runs are reproducible for debugging (set the world seed on the first creation screen).

## Systems

| System | Where |
|---|---|
| 7 races (Human, Elf, Dwarf, Beast Folk ×8 lineages, Dragonkin ×5 lineages, Vampire, Undead), lifespans, regional attitudes | `src/data/races.ts`, `locations.ts` |
| 17 family backgrounds (poor / middle / rich, surface & Underworld) | `src/data/backgrounds.ts` |
| Talent tiers: Common → Divine set how many main affinities you get (Divine = all) | `src/data/backgrounds.ts` |
| 13 affinities with neighbours: branch from a main affinity into adjacent ones | `src/data/affinities.ts` |
| Childhood years, academies (by wealth/scholarship), 8 terms of classes, graduation rank | `src/engine/phases.ts`, `src/data/academy.ts` |
| Events with choices, stat/affinity checks, NPCs | `src/data/events.ts`, `src/engine/effects.ts` |
| Turn-based spell combat, companions & apprentices join in | `src/engine/combat.ts` |
| Jobs, mercenary contracts (incl. evil ones), exploring, loot, travel | `src/engine/adventure.ts` |
| Morality scale (public deeds weigh more), prestige, infamy, 8 society ranks | `src/engine/core.ts`, `effects.ts` |
| Relationships (Nemesis → Sworn Companion) with rivals, mentors, allies | `src/engine/core.ts`, `src/ui/People.tsx` |
| Free market with drifting prices, shortages and gluts; cargo, wagons, caravans | `src/engine/world.ts`, `src/data/items.ts` |
| Land, licenses (scaled by city tier: the Royal Capital is hardest), 13 business types, upgrades, weekly income | `src/data/economy.ts` |
| Titles (Knight → Duke, or Bone Knight → Duke of Ash), becoming monarch by succession or coup | `src/engine/adventure.ts` |
| Villain path: smuggling, Dark Citadel, Dark Lord title, paladins hunting you | `src/engine/adventure.ts` |
| Apprentices; found your own academy (age 25+, affinity 60+, charter) | `src/engine/adventure.ts` |
| Dragon & beast eggs that hatch and grow through 3 stages; 14 ancient artifacts | `src/data/creatures.ts`, `items.ts` |
| The Underworld: undead start there and can never leave; its own cities, court and crown | `src/data/locations.ts` |
| Aging, natural death, endings & legacy score | `src/engine/world.ts` |

## Adding content

All content is plain TypeScript data, kept separate from the engine. Add an entry and it shows up in the game:

- **New event:** add to `EVENTS` in `src/data/events.ts`. Use `cond` to restrict it (age, race, location, morality…), and give `choices` with `effects` (gold, morality, `aff` practice, `item`, `egg`, `artifact`, `fight`, `rel`…) or a `check` against a stat or affinity.
- **New location:** add to `LOCATIONS` with `connections` (in both directions), enemies, goods, and a `scene` description (sky colours plus layers such as `forest`, `castle`, `sea`, `cave`). Add a map position in `src/ui/MapView.tsx`.
- **New enemy / item / creature / artifact / business / title / class / academy / NPC:** add to the matching file in `src/data/`.

## Art

All art is procedural SVG in `src/art/`: layered portraits (race, lineage, age, wealth, affinity colours, morality aura, hats, staffs, crowns), scene backdrops for every location, monsters, creatures at each growth stage, eggs, artifacts, icons and CSS spell effects.

To use real images later, put files in `public/art/` and map them in `src/art/registry.ts`, for example `'scene:aurelion': './art/aurelion.png'` or `'enemy:wolf': './art/wolf.png'`. Every component checks the registry first.
