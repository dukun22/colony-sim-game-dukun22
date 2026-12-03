# Koloni Nusantara — 12 buildings, 8 missions, 5 disasters, day/night

[![make.fun · best-colony-sim-game-20261203-0200](https://make.fun/badge/best-colony-sim-game-20261203-0200.svg)](https://make.fun/bounty/best-colony-sim-game-20261203-0200?utm_source=github&utm_medium=readme&utm_campaign=best-colony-sim-game-20261203-0200)
[![rank](https://make.fun/badge/best-colony-sim-game-20261203-0200/dukun22/colony-sim-game-dukun22/rank.svg)](https://make.fun/bounty/best-colony-sim-game-20261203-0200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-colony-sim-game-20261203-0200)
[![reward](https://make.fun/badge/best-colony-sim-game-20261203-0200/dukun22/colony-sim-game-dukun22/reward.svg)](https://make.fun/bounty/best-colony-sim-game-20261203-0200?utm_source=github&utm_medium=readme&utm_campaign=best-colony-sim-game-20261203-0200)

An original Indonesian archipelago colony sim, built for the [make.fun best colony sim game bounty](https://make.fun/bounty/best-colony-sim-game-20261203-0200). Settle a tropical island, gather wood, stone, food and gold, house a growing population, and keep them happy through storms, pirates and plague — until the colony is makmur (prosperous).

## How to play

You are the kepala desa of a new settlement. Click a building in the left palette (or press its key), then click a tile to build it. Workers are assigned automatically; colonists walk the island and new families arrive when food is plentiful and houses stand empty.

- **Move / build:** mouse — click palette, click tile. Keys `1`–`0`, `Q`, `W` pick a building; right-click or `X` demolishes (half refund).
- **Pause:** `Space` or `P` — **Speed:** `F` (x1 → x2 → x3) — **Restart:** `R` — **Mute:** `M`

## What is in the game

- **12 buildings:** Balai Desa, Pondok, Ladang, Penebang Kayu, Tambang, Pasar, Sumur, Kuil, Gudang, Pelabuhan, Menara Jaga, Kebun Rempah — each with its own cost, terrain rules, workers and output; adjacency bonuses (lumber next to forest, farm on fertile soil, mine on rock).
- **6 resources:** Kayu, Batu, Makanan, Emas, Penduduk (with housing cap) and Kebahagiaan (0–100, from buildings, overcrowding and hunger).
- **A living economy:** daily production and consumption, food per colonist, population growth when food is plentiful, colonists leaving when starving, storage caps raised by Gudang.
- **Day/night cycle:** a full day every 75 seconds at normal speed — dawn, noon, golden dusk, and night with glowing lanterns; a boat sails past the island.
- **5 random events:** Badai (storm damages a building), Perompak (pirates steal gold — Menara Jaga blocks them), Wabah (plague — Kuil protects), Kapal Dagang (trade ship pays for spice), Panen Raya (bumper harvest).
- **8 named missions** on the checklist: Pondok Pertama, Lumbung Penuh, Dua Puluh Jiwa, Emas Pertama, Pelabuhan Dagang, Badai Berlalu, Seratus Bahagia, Koloni Makmur. Finish all 8 to win; lose all your colonists and the colony disbands.
- **Full HUD:** resource chips, day counter and time-of-day, build palette with costs, mission checklist, a live island minimap, the colony news log, and gold/building totals.
- **Synthesised sound:** gamelan-ish pentatonic plucks and a soft wave wash, all generated with Web Audio — no audio files.

## Run it

Open `game/index.html` in a desktop browser (or serve `game/` with any static server). It plays fully offline — no network requests. `main.ts` (Node 22) copies `game/` and `screenshots/` to `/output` and writes `/output/dossier.json` via `vendor/makefun-game.ts`.
