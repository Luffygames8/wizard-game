# Mobile game review

Run from the repository root with Node 24. Install the game's locked dependencies with `npm ci`, then `npm ci --prefix tools/review`. Review tools have an isolated lockfile and are never bundled with the game.

- `npm test --prefix tools/review` runs 500 generated cases against source modules. Override FC_SEED to vary coverage. Keep the failure log for the seed and minimized counterexample.
- After `npm run build`, install browsers with `tools/review/node_modules/.bin/playwright install chromium webkit`. Run `node tools/review/phone.mjs --both` for portrait, landscape and return in a single touch session. Omit --both for Chromium only. CHROME_PATH optionally selects a system Chromium. These checks emulate mobile layouts. They cannot confirm real iOS behavior.
- `node tools/review/diff.mjs approved.png candidate.png` writes a visual diff and fails on any visible change. Use same-size, same-engine, deterministic captures. Avoid treating live animations as stable baselines.
- GitHub Actions collects reports and screenshots for seven days on matching pushes. Open the Game review run for that commit and download its artifact. Only files in tools/review/reports from that clean run are packaged. Local reports stay ignored.

## Sprite Forge handoff

Compatible with [Agent Sprite Forge eight_ways.py](https://github.com/0x0funky/agent-sprite-forge/blob/76e432ef1901038731ef4404508fe63ab9468342/skills/generate2dsprite/scripts/eight_ways.py). The painter runs separately. No credentials, generation calls or external plugins are required to import a finished set.

1. Use an eight_ways.py join export with set.json, stand.png and walk.png. A breathing stand (four columns) is accepted; only its first, standing column is imported. Keep the originals outside production folders.
2. Run `node tools/review/forge.mjs /path/to/set 0`. The last argument selects the first contact frame (0–7). The opposite contact is four steps later. Check the leading foot visually.
3. Inspect candidate-3.png (contact, idle, opposite contact), candidate-8.png (walk only) and forge.json for timing and upstream QA. Rows face down, left, right and up. The importer aligns anchors using tools/assets/standards.json and rejects clipping, empty cells and partial transparency. A warning from Forge fails review even if previews were written. Check exit status before using any output.
4. Compare against an approved sheet using diff.mjs. Verify identity, foot contact and motion by eye. Never promote candidates automatically.

Generated tests exercise the game's seeded shuffles, weighted choices, replay and preview stream restoration on cancellation. Existing asset and touch tests remain authoritative.

## Known limits (quality review, 2026-12-29)

A passing run does not cover these. The property checks miss a weighted pick that chooses a zero weight and a derived stream that ignores
its key. The importer's crop, alpha, empty-frame and warning rules have no failing-input test. `phone.mjs` opens the art test screen only
(not New Life) and still passes with the Start button invisible or the world not drawn.
