# Kebun Mentari — Kebun Empat Musim

[![make.fun](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/c/best-gardening-game-20261201-2200)

A complete, original gardening game for make.fun's **best-gardening-game-20261201-2200** bounty. It runs offline in a desktop browser from static files — no build step, no network requests.

> Draft note: the repository rank/reward badges (`rank.svg` / `reward.svg`) are added once the GitHub repository for this entry is created and approved.

## Play

Open `game/index.html` in desktop Chrome (or run `node serve.ts` and open http://localhost:8080).

- **Plant** — pick a seed in the left panel (keys 1–6), click an empty bed.
- **Water** — press Q, click a planted bed. The watering can holds 10 units; refill at the well (R).
- **Harvest** — press E, click a mature crop. Crops in their favourite season pay double.
- **Weeds** — click any weed to pull it; weeds block growth overnight.
- **End the day** — Space. Crops grow overnight if watered; two dry days wither a plant.
- **The year** — 28 days across 4 seasons (Spring, Summer, Autumn, Winter). The season calendar sits at the top of the screen. Game over after day 28, or when all 3 hearts are lost; the final score shows on the game-over screen.

## Crops

| Crop | Season | Days | Cost | Sell |
| --- | --- | --- | --- | --- |
| Wortel | Spring | 2 | 5 | 12 |
| Stroberi | Spring | 3 | 10 | 26 |
| Tomat | Summer | 3 | 8 | 22 |
| Labu | Autumn | 4 | 12 | 34 |
| Kubis Salju | Winter | 3 | 10 | 28 |
| Matahari | Any | 1 | 3 | 8 |

Favourite-season harvests pay **x2**. Every crop is drawn at four growth stages: seed, sprout, growing, mature.

## Files

- `game/index.html` + `game/style.css` — page and canvas shell
- `game/src/config.js` — crops, seasons, economy, layout
- `game/src/random.js` — seeded RNG
- `game/src/state.js` — game rules (plant, water, harvest, weeds, seasons)
- `game/src/render.js` — all canvas drawing
- `game/src/input.js` — mouse + keyboard
- `game/src/audio.js` — synthesised WebAudio sounds (no files)
- `game/src/shots.js` — deterministic showcase states for screenshots
- `game/src/main.js` — boot and game loop
- `main.ts` — hand-in program: copies `game/` + `screenshots/` and writes `dossier.json`
- `tools/render-shots.mjs` — renders the 4 screenshots with node-canvas from the game's own drawing code
- `screenshots/` — 4 real renders of the game (cover first)

## Screenshots

Rendered from the game's own code with node-canvas (`node tools/render-shots.mjs`); the same `?shot=` states also open in the browser for play-testing.

## License

MIT — see [LICENSE](LICENSE).
